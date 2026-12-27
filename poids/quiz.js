/* ============================================================
   Quiz poids : définition des étapes et calculs spécifiques.
   Chargé avant assets/engine.js qui lit window.QUIZ.
   ============================================================ */
(function(){

  /* ---------- Calculs ---------- */
  /* Poids d'équilibre selon la formule de Lorentz, qui tient compte du sexe */
  function poidsEquilibre(state) {
    const t = Number(state.answers.taille_cm) || 0;
    if (!t) return null;
    const homme = state.answers.sexe === "Homme";
    return Math.round(homme ? t - 100 - (t - 150) / 4 : t - 100 - (t - 150) / 2.5);
  }

  function calc(state) {
    const t = Number(state.answers.taille_cm) || 0;
    const p = Number(state.answers.poids_actuel) || 0;
    const pi = Number(state.answers.poids_ideal) || 0;
    const h2 = (t/100)*(t/100);
    return {
      imc: h2 ? +(p/h2).toFixed(1) : null,
      imcObjectif: h2 ? +(pi/h2).toFixed(1) : null,
      pReco: poidsEquilibre(state),
      pRecoBas: h2 ? Math.round(18.5*h2) : null,
      aPerdre: (p && pi) ? +(p-pi).toFixed(1) : null
    };
  }

  function scoreEmotionnel(state) {
    return (Number(state.answers.sucre)||0) + (Number(state.answers.stress)||0) + (Number(state.answers.echec)||0);
  }

  function estHomme(state) { return state.answers.sexe === "Homme"; }

  /* ---------- Écrans de réassurance ---------- */
  function suite(ctx) { document.getElementById("btnNext").addEventListener("click", () => ctx.next()); }

  function renderRea1(ctx) {
    const c = calc(ctx.state);
    const objectifOk = c.pRecoBas === null || Number(ctx.state.answers.poids_ideal) >= c.pRecoBas;
    const fr = n => n === null ? "–" : String(n).replace(".", ",");
    ctx.app.innerHTML = `
      <div class="art">${ctx.galets.pile(3)}</div>
      <h1>Votre objectif est ${objectifOk ? "réaliste" : "ambitieux"}</h1>
      <p class="sub">Voici ce que révèlent vos premières réponses.</p>
      <div class="chips">
        <div class="chip"><small>IMC actuel</small><b>${fr(c.imc)}</b></div>
        <div class="chip"><small>Votre objectif</small><b>&minus;${fr(c.aPerdre)} kg</b></div>
      </div>
      <div class="note"><p>${objectifOk
        ? `<b>Bonne nouvelle :</b> votre objectif de ${fr(ctx.state.answers.poids_ideal)} kg est cohérent avec votre profil. Avec la bonne méthode, il est atteignable durablement, sans frustration.`
        : `Votre objectif est en dessous de votre poids d'équilibre estimé. Nous vous accompagnerons vers un poids durable et bon pour votre santé, autour de ${c.pRecoBas} kg minimum.`}</p></div>
      <button class="btn" id="btnNext">Continuer mon bilan</button>`;
    suite(ctx);
  }

  function renderRea2(ctx) {
    const age40 = (Number(ctx.state.answers.age) || 0) >= 40;
    ctx.app.innerHTML = `
      <div class="art">${ctx.galets.perso({ c:"lavande", a:"nuage" })}</div>
      <h1>Ce n'est pas un manque de volonté</h1>
      <p class="sub">Voici ce que les régimes ignorent.</p>
      <div class="note lav"><p>
        ${age40
          ? `Après 40 ans, les <b>changements hormonaux</b> modifient la façon dont votre corps stocke et brûle les calories. Et vos envies de grignoter ne viennent pas de votre volonté : elles viennent d'<b>automatismes inconscients</b> installés depuis des années.`
          : `Vos envies de grignoter ne viennent pas de votre volonté : elles viennent d'<b>automatismes inconscients</b> installés depuis des années. Votre cerveau a appris à associer émotions et nourriture, et il rejoue ce programme sans vous demander votre avis.`}
      </p></div>
      <div class="note"><p>C'est exactement pour cela que les régimes échouent : ils s'attaquent à l'assiette, jamais à ce qui se passe dans votre tête. <b>L'autohypnose agit là où tout se joue.</b></p></div>
      <button class="btn" id="btnNext">Je comprends, continuer</button>`;
    suite(ctx);
  }

  /* Nombre de répondants affiché en R3, pilotable depuis quiz_config
     (clé repondants_poids) sans redéploiement. Un nombre est mis au format
     français (3045 devient 3 045) ; toute autre valeur est affichée telle
     quelle, et une clé vide ou absente retombe sur la valeur par défaut. */
  function nbRepondants(config) {
    const brut = String((config && config.repondants_poids) || "").trim();
    if (!brut) return (3045).toLocaleString("fr-FR");
    const n = Number(brut.replace(/\s/g, ""));
    return Number.isFinite(n) ? n.toLocaleString("fr-FR") : brut;
  }

  function renderRea3(ctx) {
    const homme = estHomme(ctx.state);
    const repondants = ctx.esc(nbRepondants(ctx.config));
    ctx.app.innerHTML = `
      <div class="art">${ctx.galets.groupe()}</div>
      <h1>${homme ? "Vous n'êtes pas seul, d'autres vivent" : "Vous n'êtes pas seule, elles vivent"} exactement la même chose</h1>
      <p class="sub">Parmi les ${homme ? "personnes" : "femmes"} qui ont réalisé ce bilan avant vous :</p>
      <div class="rapport">
        <div class="ligne"><b>${repondants}</b><span>${homme ? "personnes ont" : "femmes ont"} déjà réalisé ce bilan personnalisé</span></div>
        <div class="ligne"><b>7 sur 10</b><span>essaient de perdre du poids depuis plus d'un an</span></div>
        <div class="ligne"><b>N° 1</b><span>leur blocage principal : manger sous le coup des émotions</span></div>
      </div>
      <div class="note"><p>Leur premier souhait n'est pas de rentrer dans une taille en dessous. C'est de retrouver <b>une relation saine et apaisée avec la nourriture</b>.</p></div>
      <button class="btn" id="btnNext">Voir les dernières questions</button>`;
    suite(ctx);
  }

  function renderRythme(ctx) {
    const a = ctx.state.answers;
    ctx.app.innerHTML = `
      <div class="art">${ctx.galets.perso({ c:"sauge", a:"casque" })}</div>
      <h1>Dernière étape : votre rythme idéal</h1>
      <p class="sub">Pour construire un programme qui s'adapte à votre quotidien.</p>
      <h2 class="groupe">Temps disponible chaque jour</h2>
      <div id="optsTemps"></div>
      <h2 class="groupe">Meilleur moment pour écouter votre séance</h2>
      <div id="optsMoment"></div>
      <button class="btn" id="btnNext" disabled>Continuer</button>`;
    const btnNext = document.getElementById("btnNext");
    const maj = () => { btnNext.disabled = !(a.temps_dispo && a.moment_ecoute); };
    const groupe = (id, options, cle) => ctx.optionsGrid(document.getElementById(id), options, "trio",
      v => a[cle] === v, o => { a[cle] = o.v; maj(); });
    groupe("optsTemps", [
      { v:"10 minutes", art:{ pile:1 } }, { v:"20 minutes", art:{ pile:2 } }, { v:"30 minutes ou plus", art:{ pile:3 } }
    ], "temps_dispo");
    groupe("optsMoment", [
      { v:"Le matin au réveil", art:{ c:"sable", a:"soleil" } }, { v:"Dans la journée", art:{ c:"brume" } },
      { v:"Le soir au coucher", art:{ c:"lavande", f:"dort", a:"lune" } }
    ], "moment_ecoute");
    maj();
    btnNext.addEventListener("click", () => ctx.next({ moment_ecoute: a.moment_ecoute }));
  }

  /* ---------- Étapes ---------- */
  const STEPS = [
    { id:"sexe", type:"single", q:1, promote:true,
      title:"Vous êtes…",
      sub:"Le métabolisme diffère selon le sexe. Cette information affine le calcul de votre profil.",
      key:"sexe", layout:"grid",
      options:[ { v:"Femme", art:{ c:"lavande" } }, { v:"Homme", art:{ c:"brume" } } ] },

    { id:"age", type:"number", q:2, art:{ c:"sable" },
      title:"Quel est votre âge ?",
      sub:"Votre profil hormonal dépend de votre âge. Il influence directement la façon dont votre corps stocke et brûle les calories.",
      key:"age", unit:"ans", min:18, max:95, placeholder:"52", promote:true },

    { id:"taille", type:"number", q:3, art:{ pile:4 },
      title:"Quelle est votre taille ?",
      key:"taille_cm", unit:"cm", min:120, max:220, placeholder:"165", promote:true },

    { id:"poids", type:"number", q:4, art:{ c:"brume", a:"balance" },
      title:"Quel est votre poids actuel ?",
      sub:"Cette information reste strictement confidentielle. Elle sert uniquement à calculer votre profil.",
      key:"poids_actuel", unit:"kg", min:40, max:250, decimal:true, placeholder:"72", promote:true },

    { id:"ideal", type:"number", q:5, art:{ c:"sauge", f:"joie", a:"feuille" },
      title:"Quel poids aimeriez-vous atteindre ?",
      key:"poids_ideal", unit:"kg", min:40, max:250, decimal:true, placeholder:"63", promote:true,
      validate:(v, state) => (state.answers.poids_actuel && v >= Number(state.answers.poids_actuel))
        ? "Votre poids idéal doit être inférieur à votre poids actuel." : null,
      onAnswer:(v, state) => {
        const c = calc(state);
        return { imc_actuel: c.imc, imc_objectif: c.imcObjectif, poids_recommande: c.pReco };
      } },

    { id:"rea1", type:"custom", rea:true, render:renderRea1 },

    { id:"duree", type:"single", q:6, promote:true,
      title:"Depuis combien de temps essayez-vous de perdre du poids ?",
      key:"duree_tentative",
      layout:"grid",
      options:[ { v:"Moins de 6 mois", art:{ pile:1 } }, { v:"Entre 6 mois et 1 an", art:{ pile:2 } },
                { v:"Entre 1 et 3 ans", art:{ pile:3 } }, { v:"Plus de 3 ans", art:{ pile:4 } } ] },

    { id:"projection", type:"multi", q:7, max:2, promote:true,
      title:"Une fois votre poids idéal atteint, qu'est-ce qui changera le plus pour vous ?",
      sub:"2 réponses maximum.",
      key:"objectif_vie",
      options:[
        { v:"Une amélioration de ma santé et de ma forme physique", art:{ c:"sauge", a:"coeur" } },
        { v:"Pouvoir reporter mes vêtements préférés", art:{ c:"lavande", f:"joie", a:"tshirt" } },
        { v:"Être plus à l'aise face au regard des autres", art:{ c:"brume", a:"bulle" } },
        { v:"Une relation saine et apaisée avec la nourriture", art:{ c:"peche", a:"pomme" } },
        { v:"Plus de confiance dans mes relations personnelles et intimes", art:{ c:"sable", f:"joie", a:"famille" } }
      ] },

    { id:"obstacle", type:"single", q:8, promote:true,
      title:"Selon vous, qu'est-ce qui vous empêche aujourd'hui d'y arriver ?",
      key:"obstacle_percu",
      options:[
        { v:"Le grignotage et les envies incontrôlables", art:{ c:"peche", f:"envie", a:"biscuit" } },
        { v:"Le manque de motivation qui s'essouffle", art:{ c:"sable", f:"dort", a:"nuage" } },
        { v:"Le stress et les émotions qui prennent le dessus", art:{ c:"peche", f:"tendu", a:"eclair" } },
        { v:"Les régimes qui ne tiennent jamais sur la durée", art:{ c:"brume", f:"triste", a:"spirale" } },
        { v:"Je ne sais pas vraiment, et c'est ça le problème", art:{ c:"lavande", f:"envie", a:"interro" } }
      ] },

    { id:"morphotype", type:"single", q:9, promote:true, layout:"grid",
      title:"Quelle silhouette vous décrit le mieux ?",
      key:"morphotype",
      options:[
        { v:"V", l:"En V", t:"Épaules plus larges que les hanches", art:{ silhouette:"V" } },
        { v:"X", l:"En X", t:"Épaules et hanches alignées, taille marquée", art:{ silhouette:"X" } },
        { v:"I", l:"En I", t:"Silhouette fine et longiligne", art:{ silhouette:"I" } },
        { v:"A", l:"En A", t:"Hanches plus larges que les épaules", art:{ silhouette:"A" } },
        { v:"H", l:"En H", t:"Épaules et hanches alignées, taille peu marquée", art:{ silhouette:"H" } },
        { v:"O", l:"En O", t:"Silhouette toute en rondeurs", art:{ silhouette:"O" } }
      ] },

    { id:"symptomes", type:"multi", q:10, max:6, layout:"grid",
      title:"Quels symptômes ressentez-vous habituellement ?",
      sub:"Plusieurs réponses possibles.",
      key:"symptomes",
      options:[
        { v:"Fatigue fréquente ou manque d'énergie", art:{ c:"sable", f:"dort", a:"nuage" } },
        { v:"Ballonnements, digestion difficile", art:{ c:"peche", f:"triste", a:"repas" } },
        { v:"Sommeil perturbé", art:{ c:"lavande", f:"envie", a:"lune" } },
        { v:"Douleurs articulaires", art:{ c:"brume", f:"tendu", a:"eclair" } },
        { v:"Fringales soudaines", art:{ c:"peche", f:"envie", a:"biscuit" } },
        { v:"Aucun en particulier", art:{ c:"sauge" }, wide:true, seul:true }
      ] },

    { id:"moments", type:"multi", q:11, max:5, layout:"grid",
      title:"À quels moments ressentez-vous le besoin de grignoter ?",
      sub:"Plusieurs réponses possibles.",
      key:"moments_grignotage",
      options:[
        { v:"Dans la matinée", art:{ c:"sable", a:"soleil" } },
        { v:"Dans l'après-midi", art:{ c:"peche", f:"tendu" } },
        { v:"Le soir devant la télévision", art:{ c:"brume", a:"tv" } },
        { v:"Tard le soir ou la nuit", art:{ c:"lavande", f:"dort", a:"lune" } },
        { v:"Je ne grignote presque jamais", art:{ c:"sauge" }, wide:true, seul:true }
      ] },

    { id:"rea2", type:"custom", rea:true, render:renderRea2 },

    { id:"sucre", type:"scale", q:12, art:{ c:"peche", f:"envie", a:"biscuit" },
      title:"« J'ai du mal à résister aux envies de sucre ou de chocolat. »",
      key:"sucre" },

    { id:"stress", type:"scale", q:13, art:{ c:"brume", f:"tendu" },
      title:"« Je mange souvent à cause du stress, de l'ennui ou d'émotions négatives. »",
      key:"stress" },

    { id:"echec", type:"scale", q:14, art:{ c:"lavande", f:"triste", a:"spirale" },
      title:"« Quand je fais un écart, le sentiment d'échec me pousse à en faire encore plus. »",
      key:"echec",
      onAnswer:(v, state) => ({ score_emotionnel: scoreEmotionnel(state) }) },

    { id:"rea3", type:"custom", rea:true, render:renderRea3 },

    { id:"rythme", type:"custom", q:15, render:renderRythme },

    { id:"email", type:"email" }
  ];

  /* Frein principal déduit des réponses. Même logique que la page de résultats
     (poids/resultats/resultats.js) : les deux doivent annoncer la même chose. */
  function freinPrincipal(state) {
    const a = state.answers;
    const sucre = Number(a.sucre) || 0, stress = Number(a.stress) || 0, echec = Number(a.echec) || 0;
    const soir = [].concat(a.moments_grignotage || []).some(m => /soir|nuit/i.test(m));
    if (stress >= 4 && soir) return "le grignotage émotionnel du soir";
    if (stress >= 4) return "l'alimentation émotionnelle";
    if (sucre >= 4) return "les envies de sucre";
    if (echec >= 4) return "le cercle écart et culpabilité";
    if (soir) return "le grignotage du soir";
    if (/grignotage/i.test(a.obstacle_percu || "")) return "le grignotage et les envies";
    return "des automatismes alimentaires";
  }

  function emailTeaser(state) {
    const frein = freinPrincipal(state);
    const art = /soir/.test(frein) ? { c:"lavande", f:"envie", a:"lune" }
      : /sucre|grignotage/.test(frein) ? { c:"peche", f:"envie", a:"biscuit" }
      : /culpabilité/.test(frein) ? { c:"lavande", f:"triste", a:"spirale" }
      : { c:"peche", f:"tendu" };
    return `<div class="teaser">${window.GALETS.perso(art)}<div><small>Votre frein principal</small><b>${frein.charAt(0).toUpperCase() + frein.slice(1)}</b></div></div>`;
  }

  /* ---------- Définition lue par le moteur ---------- */
  window.QUIZ = {
    type: "poids",
    totalQuestions: 15,
    steps: STEPS,
    emailTeaser,

    /* Écran de processing affiché après la capture email, avant la redirection */
    processingSteps: [
      "Lecture de vos 15 réponses",
      "Calcul de votre poids d'équilibre",
      "Repérage de vos moments à risque",
      "Composition de votre programme"
    ],

    /* Colonnes promues au moment de la complétion (en plus de prenom, email,
       redirect_url et completed_at gérés par le moteur) */
    completionFields(state) {
      const c = calc(state);
      return {
        sexe: state.answers.sexe || null,
        age: Number(state.answers.age) || null,
        taille_cm: Number(state.answers.taille_cm) || null,
        poids_actuel: state.answers.poids_actuel ?? null,
        poids_ideal: state.answers.poids_ideal ?? null,
        imc_actuel: c.imc, imc_objectif: c.imcObjectif, poids_recommande: c.pReco,
        morphotype: state.answers.morphotype || null,
        duree_tentative: state.answers.duree_tentative || null,
        objectif_vie: [].concat(state.answers.objectif_vie || []).join(" | ") || null,
        obstacle_percu: state.answers.obstacle_percu || null,
        score_emotionnel: scoreEmotionnel(state),
        moment_ecoute: state.answers.moment_ecoute || null
      };
    }
  };
})();
