/* ============================================================
   Quiz tabac : remplace le formulaire Tally (waKQey).
   Chargé avant assets/engine.js qui lit window.QUIZ.
   ============================================================ */
(function(){

  /* ---------- Calculs ---------- */
  const vapoteur = s => s.answers.type_tabac === "Vapoteuse uniquement";

  /* Test de Fagerström (6 questions, score sur 10) avec l'interprétation de la
     HAS. Il porte sur les cigarettes : il n'est pas calculé pour la vapoteuse. */
  function fagerstrom(state) {
    const a = state.answers;
    if (vapoteur(state)) return null;
    const cig = Number(a.cigarettes_jour) || 0;
    const reveil = { "Dans les 5 premières minutes":3, "6 à 30 minutes":2, "31 à 60 minutes":1 }[a.premiere_cigarette] || 0;
    const score = reveil
      + (cig > 30 ? 3 : cig > 20 ? 2 : cig > 10 ? 1 : 0)
      + (a.lieux_interdits === "Oui" ? 1 : 0)
      + (a.cigarette_difficile === "La première de la journée" ? 1 : 0)
      + (a.matin_rapproche === "Oui" ? 1 : 0)
      + (a.fume_malade === "Oui" ? 1 : 0);
    return { score, niveau: score >= 7 ? "forte" : score >= 5 ? "moyenne" : score >= 3 ? "faible" : "très faible" };
  }

  /* Prix du paquet pilotable depuis quiz_config (clé prix_paquet_tabac).
     Défaut 12,50 €, le prix moyen en France en 2026. */
  function prixPaquet(config) {
    const n = parseFloat(String((config && config.prix_paquet_tabac) || "").replace(",", "."));
    return n > 0 ? n : 12.5;
  }

  /* Le coût n'est estimé que pour les cigarettes en paquet : le tabac à rouler
     et la vapoteuse coûtent moins cher, un chiffre serait faux. */
  function conso(state, config) {
    const cig = Number(state.answers.cigarettes_jour) || 0;
    const an = cig * 365;
    const enPaquet = state.answers.type_tabac === "Cigarettes en paquet";
    return {
      cigarettes_an: an,
      paquets_an: Math.round(an / 20),
      cout_an: enPaquet && cig ? Math.round(an / 20 * prixPaquet(config) / 10) * 10 : null
    };
  }

  /* Moment à risque mis en avant : le premier choisi, selon un ordre qui va
     des réflexes les plus ancrés aux plus occasionnels. */
  const DECLENCHEURS = {
    "En cas de stress":           ["le stress",                { c:"peche", f:"tendu", a:"eclair" }],
    "Au réveil":                  ["la cigarette du réveil",   { c:"sable", f:"envie", a:"reveil" }],
    "Avec le café":               ["le café",                  { c:"peche", f:"envie", a:"cafe" }],
    "Après les repas":            ["la fin des repas",         { c:"brume", f:"envie", a:"repas" }],
    "En pause avec les autres":   ["les pauses à plusieurs",   { c:"sauge", f:"envie", a:"bulle" }],
    "Quand je m'ennuie":          ["l'ennui",                  { c:"lavande", f:"envie", a:"tel" }],
    "À l'apéro ou en soirée":     ["les soirées",              { c:"lavande", f:"envie", a:"verre" }],
    "En voiture":                 ["la voiture",               { c:"sauge", f:"envie", a:"voiture" }]
  };
  function declencheur(state) {
    const m = [].concat(state.answers.moments_tabac || []);
    const k = Object.keys(DECLENCHEURS).find(x => m.includes(x));
    return k ? DECLENCHEURS[k] : ["des automatismes installés", { c:"lavande", f:"envie" }];
  }

  const nb = n => Number(n).toLocaleString("fr-FR");
  function suite(ctx) { document.getElementById("btnNext").addEventListener("click", () => ctx.next()); }

  /* ---------- Écrans de réassurance ---------- */
  function renderRea1(ctx) {
    const c = conso(ctx.state, ctx.config);
    const cig = Number(ctx.state.answers.cigarettes_jour) || 0;
    let corps;
    if (!cig) {
      corps = `<h1>Vous avez déjà fait un bout du chemin</h1>
        <p class="sub">Vous ne fumez plus de cigarettes. Reste le geste, et la nicotine.</p>
        <div class="note"><p>Avec la vapoteuse, on tire souvent sans s'en rendre compte, tout au long de la journée. La suite de ce bilan va montrer <b>à quels moments le réflexe se déclenche</b>.</p></div>`;
    } else {
      corps = `<h1>Une année de tabac, en chiffres</h1>
        <p class="sub">Avec ${nb(cig)} cigarette${cig > 1 ? "s" : ""} par jour, voici ce que cela représente.</p>
        <div class="chips">
          <div class="chip"><small>Cigarettes par an</small><b>${nb(c.cigarettes_an)}</b></div>
          ${c.cout_an
            ? `<div class="chip"><small>Budget par an</small><b>${nb(c.cout_an)} €</b></div>`
            : `<div class="chip"><small>Cigarettes par mois</small><b>${nb(Math.round(cig * 30.4))}</b></div>`}
        </div>
        <div class="note"><p>${c.cout_an
          ? `C'est environ <b>${nb(Math.round(c.cout_an / 12))} € par mois</b> que vous pourriez garder pour vous, pour vos proches ou pour un projet.`
          : `Autant de fois où le geste se répète. C'est justement ce qui en fait <b>un automatisme</b>, plus qu'une envie.`}</p></div>
        ${c.cout_an ? `<p class="source">Estimation sur la base d'un paquet de 20 à ${prixPaquet(ctx.config).toFixed(2).replace(".", ",")} €.</p>` : ""}`;
    }
    ctx.app.innerHTML = `<div class="art">${ctx.galets.perso({ c:"sable", a: c.cout_an ? "piece" : "souffle" })}</div>${corps}
      <button class="btn" id="btnNext">Continuer mon bilan</button>`;
    suite(ctx);
  }

  function renderRea2(ctx) {
    ctx.app.innerHTML = `
      <div class="art">${ctx.galets.perso({ c:"lavande", a:"nuage" })}</div>
      <h1>Ce n'est pas un manque de volonté</h1>
      <p class="sub">La nicotine n'explique pas tout.</p>
      <div class="note lav"><p>Une grande partie de vos cigarettes part toute seule. Le café appelle la cigarette, la pause appelle la cigarette, le stress appelle la cigarette. À force d'être répétés, ces gestes sont devenus des <b>automatismes</b>.</p></div>
      <div class="note"><p>Les patchs et les gommes s'occupent de la nicotine, pas du réflexe. C'est sur ce réflexe que travaille l'autohypnose, <b>dans un état de détente profonde</b>.</p></div>
      <button class="btn" id="btnNext">Je comprends, continuer</button>`;
    suite(ctx);
  }

  function renderRea3(ctx) {
    ctx.app.innerHTML = `
      <div class="art">${ctx.galets.groupe()}</div>
      <h1>Votre corps récupère plus vite qu'on ne le croit</h1>
      <p class="sub">Après la dernière cigarette :</p>
      <div class="rapport">
        <div class="ligne"><b>20 min</b><span>la tension et le rythme cardiaque reviennent à la normale</span></div>
        <div class="ligne"><b>48 h</b><span>le goût et l'odorat s'améliorent</span></div>
        <div class="ligne"><b>72 h</b><span>respirer devient plus facile</span></div>
        <div class="ligne"><b>1 an</b><span>le risque de crise cardiaque a diminué de moitié</span></div>
      </div>
      <div class="note"><p>Et vous êtes loin d'être une exception : <b>plus d'un fumeur quotidien sur deux</b> a envie d'arrêter.</p></div>
      <p class="source">Sources : VIDAL ; Santé publique France, Baromètre 2024.</p>
      <button class="btn" id="btnNext">Voir la dernière question</button>`;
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
  const ouiNon = (oui, non) => [ { v:"Oui", art:oui }, { v:"Non", art:non } ];

  const STEPS = [
    { id:"sexe", type:"single", q:1, promote:true,
      title:"Vous êtes…",
      key:"sexe", layout:"grid",
      options:[ { v:"Femme", art:{ c:"lavande" } }, { v:"Homme", art:{ c:"brume" } },
                { v:"Je préfère ne pas le dire", art:{ c:"sauge" }, wide:true } ] },

    { id:"age", type:"number", q:2, art:{ c:"sable" },
      title:"Quel est votre âge ?",
      sub:"Il aide à situer vos habitudes. Cette information reste confidentielle.",
      key:"age", unit:"ans", min:18, max:95, placeholder:"45", promote:true },

    { id:"anciennete", type:"single", q:3,
      title:"Depuis combien de temps fumez-vous ?",
      key:"anciennete", layout:"grid",
      options:[ { v:"Moins de 5 ans", art:{ pile:1 } }, { v:"5 à 10 ans", art:{ pile:2 } },
                { v:"10 à 20 ans", art:{ pile:3 } }, { v:"Plus de 20 ans", art:{ pile:4 } } ] },

    { id:"type", type:"single", q:4,
      title:"Que fumez-vous le plus souvent ?",
      key:"type_tabac", layout:"grid",
      options:[ { v:"Cigarettes en paquet", art:{ c:"sable", f:"envie", a:"cigarette" } },
                { v:"Tabac à rouler", art:{ c:"peche", f:"envie", a:"rouler" } },
                { v:"Cigarettes et vapoteuse", art:{ c:"brume", f:"envie", a:"souffle" } },
                { v:"Vapoteuse uniquement", art:{ c:"lavande", f:"envie", a:"vapoteuse" } } ] },

    { id:"cigarettes", type:"number", q:5, art:{ c:"peche", f:"envie", a:"cigarette" },
      title:"Combien de cigarettes fumez-vous par jour, en moyenne ?",
      sub: s => vapoteur(s) ? "Indiquez 0 si vous n'en fumez plus du tout." : "Un ordre de grandeur suffit.",
      key:"cigarettes_jour", unit:"par jour", min:0, max:100, placeholder:"15",
      validate:(v, s) => (v === 0 && !vapoteur(s)) ? "Indiquez au moins 1, même si c'est irrégulier." : null },

    { id:"rea1", type:"custom", rea:true, render:renderRea1 },

    { id:"raisons", type:"multi", q:6, max:3, promote:true,
      title:"Qu'est-ce qui vous donne le plus envie d'arrêter ?",
      sub:"3 réponses maximum.",
      key:"objectif_vie", layout:"list",
      options:[
        { v:"Protéger ma santé", art:{ c:"sauge", a:"coeur" } },
        { v:"Retrouver mon souffle", art:{ c:"brume", f:"joie", a:"souffle" } },
        { v:"Être libre, ne plus en dépendre", art:{ c:"lavande", f:"joie", a:"oiseau" } },
        { v:"Mes enfants, mes proches", art:{ c:"peche", a:"famille" } },
        { v:"L'argent que ça me coûte", art:{ c:"sable", a:"piece" } },
        { v:"L'odeur, la peau, les dents", art:{ c:"sauge", f:"joie", a:"feuille" } }
      ] },

    { id:"methodes", type:"multi", q:7, max:6,
      title:"Qu'avez-vous déjà essayé pour arrêter ?",
      sub:"Plusieurs réponses possibles.",
      key:"methodes_essayees", layout:"grid",
      options:[
        { v:"Patchs, gommes ou sprays", art:{ c:"peche", a:"patch" } },
        { v:"L'arrêt net, à la volonté", art:{ c:"brume", f:"tendu", a:"stop" } },
        { v:"La vapoteuse", art:{ c:"lavande", a:"vapoteuse" } },
        { v:"Médecin ou tabacologue", art:{ c:"sauge", a:"croix" } },
        { v:"Acupuncture ou laser", art:{ c:"sable", a:"feuille" } },
        { v:"Application ou livre", art:{ c:"brume", a:"tel" } },
        { v:"Rien encore, c'est la première fois", art:{ c:"sauge", f:"joie" }, wide:true, seul:true }
      ] },

    /* Test de Fagerström : formulations validées, ne pas les reformuler */
    { id:"reveil", type:"single", q:8,
      title:"Le matin, combien de temps après votre réveil fumez-vous votre première cigarette ?",
      sub: s => vapoteur(s) ? "Ou votre première bouffée de vapoteuse." : "",
      key:"premiere_cigarette", layout:"grid",
      options:[ { v:"Dans les 5 premières minutes", art:{ c:"peche", f:"envie", a:"reveil" } },
                { v:"6 à 30 minutes", art:{ c:"sable", f:"envie", a:"cafe" } },
                { v:"31 à 60 minutes", art:{ c:"brume", a:"soleil" } },
                { v:"Plus de 60 minutes", art:{ c:"sauge" } } ] },

    { id:"interdits", type:"single", q:9, art:{ c:"brume", f:"tendu", a:"interdit" },
      title:"Trouvez-vous difficile de ne pas fumer dans les endroits où c'est interdit ?",
      sub:"Au cinéma, dans le train, en réunion…",
      key:"lieux_interdits", layout:"grid",
      options: ouiNon({ c:"peche", f:"tendu" }, { c:"sauge" }) },

    { id:"difficile", type:"single", q:10,
      title:"À quelle cigarette renonceriez-vous le plus difficilement ?",
      sub: s => vapoteur(s) ? "Répondez en pensant à votre vapoteuse." : "",
      key:"cigarette_difficile", layout:"grid",
      options:[ { v:"La première de la journée", art:{ c:"sable", f:"envie", a:"soleil" } },
                { v:"Une autre", art:{ c:"lavande", f:"envie", a:"cigarette" } } ] },

    { id:"matin", type:"single", q:11, art:{ c:"sable", f:"envie", a:"reveil" },
      title:"Fumez-vous davantage dans les premières heures de la matinée que le reste de la journée ?",
      sub: s => vapoteur(s) ? "Répondez en pensant à votre vapoteuse." : "",
      key:"matin_rapproche", layout:"grid",
      options: ouiNon({ c:"peche", f:"envie" }, { c:"sauge" }) },

    { id:"malade", type:"single", q:12, art:{ c:"brume", f:"triste", a:"thermo" },
      title:"Fumez-vous même quand une maladie vous oblige à rester au lit presque toute la journée ?",
      sub: s => vapoteur(s) ? "Répondez en pensant à votre vapoteuse." : "",
      key:"fume_malade", layout:"grid",
      options: ouiNon({ c:"peche", f:"triste" }, { c:"sauge" }) },

    { id:"rea2", type:"custom", rea:true, render:renderRea2 },

    { id:"moments", type:"multi", q:13, max:8,
      title:"À quels moments l'envie est-elle la plus forte ?",
      sub:"Plusieurs réponses possibles.",
      key:"moments_tabac", layout:"grid",
      options:[ "Au réveil","Avec le café","Après les repas","En cas de stress","En pause avec les autres",
                "À l'apéro ou en soirée","En voiture","Quand je m'ennuie" ].map(v => ({ v, art:DECLENCHEURS[v][1] })) },

    { id:"frein", type:"single", q:14, promote:true,
      title:"Qu'est-ce qui vous retient le plus d'arrêter ?",
      key:"obstacle_percu", layout:"list",
      options:[
        { v:"La peur du manque", art:{ c:"peche", f:"tendu", a:"spirale" } },
        { v:"La peur de prendre du poids", art:{ c:"brume", f:"triste", a:"balance" } },
        { v:"Devenir irritable, à cran", art:{ c:"peche", f:"tendu", a:"eclair" } },
        { v:"Rechuter au premier coup dur", art:{ c:"lavande", f:"triste", a:"nuage" } },
        { v:"Perdre mes moments de pause", art:{ c:"sable", f:"envie", a:"cafe" } }
      ] },

    { id:"rea3", type:"custom", rea:true, render:renderRea3 },

    { id:"rythme", type:"custom", q:15, render:renderRythme },

    { id:"email", type:"email" }
  ];

  function emailTeaser(state) {
    const f = fagerstrom(state), [nom, art] = declencheur(state);
    const maj = t => t.charAt(0).toUpperCase() + t.slice(1);
    return `<div class="teaser">${window.GALETS.perso(art)}<div>${f
      ? `<small>Votre dépendance à la nicotine</small><b>${maj(f.niveau)}, ${f.score} sur 10</b><small>Moment le plus à risque : ${nom}</small>`
      : `<small>Votre moment le plus à risque</small><b>${maj(nom)}</b>`}</div></div>`;
  }

  /* ---------- Définition lue par le moteur ---------- */
  window.QUIZ = {
    type: "tabac",
    totalQuestions: 15,
    steps: STEPS,
    emailTeaser,
    legal: "En cas de forte dépendance, parlez-en à votre médecin ou à un tabacologue, ou appelez le 39 89 (Tabac info service).",

    /* Utilisée tant que la clé redirect_url_results_tabac n'existe pas dans
       quiz_config, pour ne jamais tomber sur la page de résultats du poids. */
    resultsUrl: "https://app.hypnotyse.com/resultat",

    processingSteps: [
      "Lecture de vos 15 réponses",
      "Calcul de votre niveau de dépendance",
      "Repérage de vos moments à risque",
      "Composition de votre programme"
    ],

    /* Les réponses propres au tabac vivent dans answers. Le bilan calculé y est
       ajouté pour la page de résultats, lue via quiz_get. */
    completionFields(state) {
      const f = fagerstrom(state);
      const a = state.answers;
      return {
        sexe: a.sexe || null,
        age: Number(a.age) || null,
        objectif_vie: [].concat(a.objectif_vie || []).join(" | ") || null,
        obstacle_percu: a.obstacle_percu || null,
        moment_ecoute: a.moment_ecoute || null,
        answers: Object.assign({}, a, { bilan: Object.assign({
          fagerstrom: f ? f.score : null,
          dependance: f ? f.niveau : null,
          declencheur: declencheur(state)[0]
        }, conso(state, CONFIG)) })
      };
    }
  };
})();
