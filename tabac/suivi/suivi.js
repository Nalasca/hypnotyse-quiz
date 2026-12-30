/* ============================================================
   Bilan d'étape du programme Arrêt du tabac : questions et conseils.
   Le moteur est dans assets/suivi.js.
   ============================================================ */
(function(){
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

  const questions = [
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

  window.SUIVI = {
    programme: "tabac",
    cours: "https://app.hypnotyse.com/school/course/tabac",
    whatsappTexte: "Bonjour Nicolas, je viens de remplir mon bilan du programme Arrêt du tabac.",
    sante: "Un doute sur votre santé pendant l'arrêt ? Parlez-en à votre médecin ou à votre pharmacien, ou appelez Tabac info service au 39 89.",
    questions, seances: SEANCES,
    preparer: a => { if (a.statut === PAS_COMMENCE) { a.seances = "Aucune"; delete a.moments; } },
    conseils: r => {
      const c = CONSEILS[r.statut], moments = r.statut === PAS_COMMENCE ? [] : r.moments || [];
      const precis = PAR_MOMENT.find(([m]) => moments.includes(m));
      const envies = moments.length && !moments.includes(AUCUN) ? 10 : null;
      return { art: c.art, titre: c.titre, textes: c.textes,
        seances: [c.seance, precis ? precis[1] : envies].filter(Boolean),
        notes: ["<b>Un patch, des gommes, un traitement ? Continuez.</b> Ils s'occupent du manque de nicotine, l'hypnose s'occupe du geste. Les deux se complètent. Vous n'en avez pas ? Votre pharmacien peut vous conseiller."] };
    }
  };
})();
