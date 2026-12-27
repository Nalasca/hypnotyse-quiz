/* ============================================================
   Bilan d'étape des clientes du programme Arrêt du tabac.
   Remplace les formulaires Tally wkKBbM et mJXR24.

   Adresse : /tabac/suivi?j=7 (j = jour de la séquence email, facultatif).
   Enregistrement : RPC bilan_submit (table bilans), puis alerte Telegram à
   Nicolas par la fonction Edge alertes-telegram.
   Hors de hypnotyse.com, rien n'est enregistré, sauf avec ?reel=1.
   ============================================================ */
(function(){
  const SUPABASE_URL = "https://ydyogdzwdudmuzbpsozz.supabase.co";
  const SUPABASE_KEY = "sb_publishable_W8FTMb_XDkEKO4XbRRB7CQ_YJEURUS-";
  const COURS = "https://app.hypnotyse.com/school/course/tabac";
  const WHATSAPP = "https://wa.me/33615127199?text=";

  const params = new URLSearchParams(location.search);
  const APERCU = !/(^|\.)hypnotyse\.com$/.test(location.hostname) && !params.has("reel");
  const jour = /^\d{1,3}$/.test(params.get("j") || "") ? "j" + params.get("j") : "libre";

  const ARRETE = "Je ne fume plus", MOINS = "Je fume moins", REFUME = "J'avais arrêté, puis j'ai refumé",
        PAREIL = "Je fume autant qu'avant", PAS_COMMENCE = "Je n'ai pas encore commencé les séances";
  const AUCUN = "Aucun en particulier";

  const SEANCES = {
    1:  ["Séance 1", "Aujourd'hui est un jour à marquer d'une pierre blanche", 5557775],
    3:  ["Séance 3", "La meilleure façon de redevenir non-fumeur", 5560595],
    6:  ["Séance 6", "J'ai confiance dans mes capacités à faire le bon choix", 5560688],
    7:  ["Séance 7", "J'apprends à calmer mes émotions et mes pulsions", 5560719],
    8:  ["Séance 8", "Je peux me faire pleinement confiance", 5560768],
    10: ["Séance 10", "Je passe au travers des sensations de manque", 5560883],
    11: ["Séance 11", "Je suis en paix car j'ai fait le bon choix", 5560893],
    bonus: ["Séance bonus", "Ne pas compenser par la nourriture", 5710924]
  };
  /* Moment difficile -> séance à réécouter, du plus précis au plus général */
  const PAR_MOMENT = [["L'envie de grignoter", "bonus"], ["Le stress", 7], ["Les soirées, l'alcool", 8]];

  const QUESTIONS = [
    { cle:"statut", type:"un", art:{ c:"sauge", f:"calme" }, titre:"Où en êtes-vous avec la cigarette, aujourd'hui ?",
      sous:"Il n'y a pas de mauvaise réponse. Répondez simplement ce qui est vrai.",
      options:[
        { v:ARRETE, art:{ c:"sauge", f:"joie" } }, { v:MOINS, art:{ c:"brume", f:"calme" } },
        { v:REFUME, art:{ c:"peche", f:"tendu" } }, { v:PAREIL, art:{ c:"sable", f:"envie" } },
        { v:PAS_COMMENCE, art:{ c:"lavande", f:"dort" } } ] },
    { cle:"seances", type:"un", art:{ c:"lavande", a:"casque" }, titre:"Combien de séances avez-vous écoutées ?",
      si: r => r.statut !== PAS_COMMENCE,
      options:[{ v:"1 à 3" }, { v:"4 à 7" }, { v:"8 à 10" }, { v:"Les 11, ou plus" }] },
    { cle:"motivation", type:"note", art:{ c:"peche", f:"calme", a:"coeur" }, titre:"Votre motivation, en ce moment ?",
      bas:"Au plus bas", haut:"Au plus haut" },
    { cle:"moments", type:"plusieurs", grille:true, titre:"Quels moments restent les plus difficiles ?", sous:"Plusieurs réponses possibles.",
      si: r => r.statut !== PAS_COMMENCE,
      options:[
        { v:"Le matin au réveil", art:{ c:"sable", a:"soleil" } }, { v:"Le café", art:{ c:"peche", a:"cafe" } },
        { v:"La fin des repas", art:{ c:"sauge", a:"repas" } }, { v:"Le stress", art:{ c:"peche", f:"tendu", a:"eclair" } },
        { v:"L'ennui", art:{ c:"brume", f:"dort", a:"nuage" } }, { v:"Les soirées, l'alcool", art:{ c:"lavande", a:"verre" } },
        { v:"En voiture", art:{ c:"sauge", a:"voiture" } }, { v:"Avec d'autres fumeurs", art:{ c:"brume", f:"envie", a:"cigarette" } },
        { v:"L'envie de grignoter", art:{ c:"sable", f:"envie", a:"biscuit" } }, { v:AUCUN, seul:true, art:{ c:"sauge", f:"joie" } } ] },
    { cle:"fin", type:"fin" }
  ];

  const app = document.getElementById("app"), fill = document.getElementById("progressFill"),
        label = document.getElementById("progressLabel"), retour = document.getElementById("btnBack");
  const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() :
    "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random()*16|0; return (c==="x"?r:(r&3|8)).toString(16); });

  const reponses = {};
  const id = uuid();          /* un même envoi répété garde le même identifiant : pas de doublon */
  let i = 0;
  const visibles = () => QUESTIONS.filter(q => !q.si || q.si(reponses));

  document.getElementById("logoArt").innerHTML = GALETS.logo;
  retour.addEventListener("click", () => { if (i > 0) { i--; rendre(); } });
  function suivant() { i++; window.scrollTo(0, 0); rendre(); }

  function rendre() {
    const qs = visibles(), q = qs[i];
    fill.style.width = Math.round((i + 1) / qs.length * 100) + "%";
    label.textContent = (i + 1) + " / " + qs.length;
    retour.classList.toggle("visible", i > 0);
    app.className = "screen";
    if (q.type === "fin") return rendreFin();
    app.innerHTML = `${q.art ? `<div class="art">${GALETS.perso(q.art)}</div>` : ""}<h1>${q.titre}</h1>
      ${q.sous ? `<p class="sub">${q.sous}</p>` : `<div class="esp"></div>`}<div id="zone"></div>`;
    const zone = document.getElementById("zone");
    if (q.type === "note") return rendreNote(q, zone);
    rendreOptions(q, zone);
  }

  function rendreOptions(q, zone) {
    const multi = q.type === "plusieurs";
    const choix = new Set(multi ? reponses[q.cle] || [] : [reponses[q.cle]]);
    zone.innerHTML = `<div class="opts ${q.grille ? "grid" : "list"}">${q.options.map((o, n) =>
      `<button type="button" class="opt${q.grille ? "" : " wide"}" data-n="${n}">${o.art ? GALETS.perso(o.art) : ""}<span>${esc(o.v)}</span></button>`).join("")}</div>
      ${multi ? `<button class="btn" id="btnNext" type="button">Continuer</button>` : ""}`;
    const boutons = [...zone.querySelectorAll(".opt")], btn = document.getElementById("btnNext");
    const maj = () => {
      boutons.forEach(b => { const on = choix.has(q.options[b.dataset.n].v); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      if (btn) btn.disabled = !choix.size;
    };
    let parti = false;
    boutons.forEach(b => b.addEventListener("click", () => {
      const o = q.options[b.dataset.n];
      if (!multi) {
        if (parti) return;
        parti = true; choix.clear(); choix.add(o.v); reponses[q.cle] = o.v; maj();
        return void setTimeout(suivant, 260);
      }
      if (choix.has(o.v)) choix.delete(o.v);
      else { if (o.seul) choix.clear(); else q.options.filter(x => x.seul).forEach(x => choix.delete(x.v)); choix.add(o.v); }
      maj();
    }));
    if (btn) btn.addEventListener("click", () => { reponses[q.cle] = [...choix]; suivant(); });
    maj();
  }

  function rendreNote(q, zone) {
    zone.innerHTML = `<div class="scale dix">${Array.from({ length: 11 }, (_, n) =>
      `<button type="button" data-n="${n}"${reponses[q.cle] === n ? ` class="on"` : ""}>${n}</button>`).join("")}</div>
      <div class="scale-legend"><span>0 : ${q.bas.toLowerCase()}</span><span>10 : ${q.haut.toLowerCase()}</span></div>`;
    let parti = false;
    zone.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      if (parti) return;
      parti = true;
      zone.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
      reponses[q.cle] = Number(b.dataset.n);
      setTimeout(suivant, 260);
    }));
  }

  function rendreFin() {
    app.innerHTML = `<h1>Un mot à ajouter ?</h1>
      <p class="sub">Une victoire, une difficulté, une question. C'est Nicolas qui lit.</p>
      <div class="field"><label for="fMsg">Votre message (facultatif)</label>
        <textarea id="fMsg" rows="4" maxlength="1500" placeholder="Ce qui vous a surpris, ce qui coince encore…">${esc(reponses.message || "")}</textarea></div>
      <div class="field"><label for="fPrenom">Votre prénom</label>
        <input id="fPrenom" type="text" autocomplete="given-name" maxlength="80" value="${esc(reponses.prenom || "")}"></div>
      <div class="field"><label for="fEmail">L'adresse email de votre commande</label>
        <input id="fEmail" type="email" autocomplete="email" inputmode="email" value="${esc(reponses.email || "")}"></div>
      <label class="consent"><input type="checkbox" id="fRappel"${reponses.rappel ? " checked" : ""}>
        <span>J'aimerais que Nicolas m'écrive.</span></label>
      <div class="hint" id="hint" role="alert"></div>
      <button class="btn" id="btnNext" type="button">Voir mes conseils</button>
      <p class="legal">Vos réponses servent uniquement à vous accompagner dans le programme. Elles ne sont jamais utilisées pour la publicité.</p>`;
    const $ = x => document.getElementById(x), hint = $("hint"), btn = $("btnNext");
    const lire = () => Object.assign(reponses, { message: $("fMsg").value.trim(), prenom: $("fPrenom").value.trim(),
      email: $("fEmail").value.trim(), rappel: $("fRappel").checked });
    app.addEventListener("input", lire);
    btn.addEventListener("click", async () => {
      lire();
      if (!reponses.prenom) return void (hint.textContent = "Merci d'indiquer votre prénom.");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(reponses.email)) return void (hint.textContent = "Merci d'indiquer une adresse email valide.");
      hint.textContent = ""; btn.disabled = true; btn.textContent = "Envoi…";
      if (await envoyer()) { app.removeEventListener("input", lire); return rendreConseils(); }
      btn.disabled = false; btn.textContent = "Réessayer";
      hint.textContent = "L'envoi n'a pas fonctionné. Vérifiez votre connexion, puis réessayez.";
    });
  }

  async function envoyer() {
    if (APERCU) return true;
    const { prenom, email, ...answers } = reponses;
    if (answers.statut === PAS_COMMENCE) { answers.seances = "Aucune"; delete answers.moments; }
    try {
      const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/bilan_submit", {
        method: "POST", headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ p_id: id, p_fields: { program_id: "tabac", etape: jour, prenom, email, answers, page: location.pathname,
          source: params.has("reel") ? "test" : "form" } })
      });
      return res.ok && (await res.json()).ok === true;
    } catch (e) { return false; }
  }

  /* ---------- Réponse immédiate, selon la situation ---------- */
  const CONSEILS = {
    [ARRETE]: { art:{ c:"sauge", f:"joie", a:"oiseau" }, titre:"vous ne fumez plus. Bravo.", seance:11,
      textes:["C'est vous qui l'avez fait, un moment après l'autre.",
              "Une envie peut encore passer, même quand tout va bien. Elle ne veut pas dire que ça ne marche pas : elle monte, puis elle redescend. Gardez une séance sous la main pour ces moments-là."] },
    [MOINS]: { art:{ c:"brume", f:"joie", a:"feuille" }, titre:"quelque chose a déjà bougé.", seance:6,
      textes:["Chaque cigarette que vous n'avez pas allumée, c'est un réflexe qui a perdu un peu de terrain.",
              "Continuez, une séance après l'autre. C'est l'ensemble du programme qui fait le travail, et chaque écoute ajoute la sienne."] },
    [REFUME]: { art:{ c:"peche", f:"calme", a:"coeur" }, titre:"rien n'est perdu.", seance:8,
      textes:["Vous avez déjà vécu des moments sans fumer. Une cigarette ne les efface pas.",
              "Regardez simplement ce qui s'est passé juste avant : l'endroit, l'humeur, les gens. C'est l'information la plus utile que vous ayez. Puis reprenez dès aujourd'hui, sans attendre lundi."] },
    [PAREIL]: { art:{ c:"sable", f:"calme", a:"bulle" }, titre:"merci de l'avoir dit.", seance:3,
      textes:["Ce n'est pas un échec. Le changement vient avec la répétition, pas d'une séance en particulier, et il n'arrive pas au même moment pour tout le monde.",
              "Reprenez au calme, avec un casque, sans rien faire d'autre en même temps. Et écrivez-moi, on regarde ensemble ce qui bloque."] },
    [PAS_COMMENCE]: { art:{ c:"lavande", f:"calme", a:"lune" }, titre:"le bon moment, ça peut être ce soir.", seance:1,
      textes:["Vous n'avez rien à préparer, et vous n'avez pas besoin d'avoir arrêté pour commencer.",
              "Vingt minutes, un casque, un endroit calme. La première séance vous attend."] }
  };

  function rendreConseils() {
    const c = CONSEILS[reponses.statut], moments = reponses.statut === PAS_COMMENCE ? [] : reponses.moments || [];
    const precis = PAR_MOMENT.find(([m]) => moments.includes(m));
    const envies = moments.length && !moments.includes(AUCUN) ? 10 : null;
    const liste = [...new Set([c.seance, precis ? precis[1] : envies].filter(Boolean))];
    fill.style.width = "100%"; label.textContent = ""; retour.classList.remove("visible");
    window.scrollTo(0, 0);
    app.className = "screen rea";
    app.innerHTML = `<div class="art">${GALETS.perso(c.art)}</div>
      <h1>${esc(reponses.prenom)}, ${c.titre}</h1><div class="esp"></div>
      <div class="note"><p>${c.textes.join("</p><p>")}</p></div>
      <div class="note lav"><p><b>Un patch, des gommes, un traitement ? Continuez.</b> Ils s'occupent du manque de nicotine, l'hypnose s'occupe du geste. Les deux se complètent. Vous n'en avez pas ? Votre pharmacien peut vous conseiller.</p></div>
      <p class="groupe">${liste.length > 1 ? "Les séances à écouter maintenant" : "La séance à écouter maintenant"}</p>
      <div class="opts list">${liste.map(n => `<a class="opt wide" href="${COURS}/lecture/${SEANCES[n][2]}">${GALETS.perso({ c:"lavande", a:"casque" })}<span><b>${SEANCES[n][0]}</b><small>${SEANCES[n][1]}</small></span></a>`).join("")}</div>
      <a class="btn" href="${WHATSAPP}${encodeURIComponent("Bonjour Nicolas, je viens de remplir mon bilan du programme Arrêt du tabac.")}">Écrire à Nicolas sur WhatsApp</a>
      <p class="legal">${reponses.rappel ? "C'est noté, Nicolas vous écrira. " : ""}Un doute sur votre santé pendant l'arrêt ? Parlez-en à votre médecin ou à votre pharmacien, ou appelez Tabac info service au 39 89.</p>`;
  }

  if (APERCU) document.body.classList.add("apercu");
  rendre();
})();
