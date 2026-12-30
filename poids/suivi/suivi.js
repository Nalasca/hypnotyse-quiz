/* ============================================================
   Bilan d'étape du programme Perte de poids : questions et conseils.
   Remplace les formulaires Tally meANB0 (7 jours), meAbGk (14 jours) et
   celui des 21 jours. Le moteur est dans assets/suivi.js.

   Volontairement, on ne demande pas le poids : le programme invite à ne
   pas se peser les premiers jours. Aucune promesse chiffrée.
   ============================================================ */
(function(){
  const NET = "Je sens de vrais changements", DOUX = "Ça bouge, doucement", RIEN = "Rien de flagrant pour l'instant",
        DUR = "J'ai du mal à suivre les séances", PAS_COMMENCE = "Je n'ai pas encore commencé";
  const AUCUN = "Aucun en particulier", RIEN_ENCORE = "Rien pour l'instant";

  const SEANCES = {
    1:  ["Jour 1", "Un jour à marquer d'une pierre blanche", 2778649],
    4:  ["Jour 4", "Mieux comprendre son désir de manger", 3642812],
    5:  ["Jour 5", "La juste quantité remplit mes besoins", 3642842],
    6:  ["Jour 6", "Reconnaître et choisir ce qui est bon pour moi", 3642863],
    7:  ["Jour 7", "Mon intuition me guide dans le choix de mes aliments", 4003681],
    8:  ["Jour 8", "Prendre le temps de goûter ce que je mange", 3696998],
    9:  ["Jour 9", "Les petits ruisseaux font les grands fleuves", 3697037],
    10: ["Jour 10", "Je cesse de nourrir mes émotions", 3709084],
    11: ["Jour 11", "Je respecte mon corps en toutes circonstances", 3709103],
    12: ["Jour 12", "Je sais maintenant faire les bons choix pour moi", 3709122],
    17: ["Jour 17", "Je contrôle parfaitement mes envies", 3709237],
    19: ["Jour 19", "Je me libère de ma culpabilité car je n'en ai plus besoin", 3709281]
  };
  /* Moment difficile -> séances utiles, de la plus précise à la plus générale.
     On prend la première que la personne a déjà pu écouter. */
  const PAR_MOMENT = [["Le stress, les émotions", [10, 4]], ["Les envies de sucré", [17, 4]], ["La culpabilité", [19, 11, 6]],
    ["Le grignotage du soir", [17, 10, 4]], ["Les grandes quantités", [8, 5]], ["Les repas avec les autres", [12, 6]],
    ["L'ennui", [4]], ["La fatigue", [11, 7]]];

  const questions = [
    { cle:"statut", type:"un", art:{ c:"sauge", f:"calme" }, titre:"Comment ça se passe depuis le début du programme ?",
      sous:"Il n'y a pas de mauvaise réponse. Répondez simplement ce qui est vrai.",
      options:[
        { v:NET, art:{ c:"sauge", f:"joie" } }, { v:DOUX, art:{ c:"brume", f:"calme" } },
        { v:RIEN, art:{ c:"sable", f:"calme" } }, { v:DUR, art:{ c:"peche", f:"tendu" } },
        { v:PAS_COMMENCE, art:{ c:"lavande", f:"dort" } } ] },
    { cle:"seances", type:"un", art:{ c:"lavande", a:"casque" }, titre:"Combien de séances avez-vous écoutées ?",
      si: r => r.statut !== PAS_COMMENCE,
      options:[{ v:"1 à 3" }, { v:"4 à 7" }, { v:"8 à 14" }, { v:"15 à 21, ou plus" }] },
    { cle:"motivation", type:"note", art:{ c:"peche", f:"calme", a:"coeur" }, titre:"Votre motivation, en ce moment ?",
      bas:"Au plus bas", haut:"Au plus haut" },
    { cle:"progres", type:"plusieurs", grille:true, titre:"Qu'est-ce qui a déjà changé, même un peu ?", sous:"Plusieurs réponses possibles.",
      si: r => r.statut !== PAS_COMMENCE,
      options:[
        { v:"Je grignote moins", art:{ c:"sauge", a:"biscuit" } }, { v:"Je mange plus lentement", art:{ c:"sable", a:"repas" } },
        { v:"Je sens quand je n'ai plus faim", art:{ c:"brume", f:"joie" } }, { v:"J'ai moins envie de sucré", art:{ c:"peche", f:"joie" } },
        { v:"Je me sens plus calme", art:{ c:"lavande", a:"feuille" } }, { v:"Je dors mieux", art:{ c:"brume", f:"dort", a:"lune" } },
        { v:"Je me regarde autrement", art:{ c:"peche", f:"calme", a:"coeur" } }, { v:RIEN_ENCORE, seul:true, art:{ c:"sable", f:"calme" } } ] },
    { cle:"moments", type:"plusieurs", grille:true, titre:"Qu'est-ce qui reste le plus difficile ?", sous:"Plusieurs réponses possibles.",
      si: r => r.statut !== PAS_COMMENCE,
      options:[
        { v:"Le grignotage du soir", art:{ c:"lavande", f:"envie", a:"lune" } }, { v:"Les envies de sucré", art:{ c:"peche", f:"envie", a:"biscuit" } },
        { v:"Le stress, les émotions", art:{ c:"peche", f:"tendu", a:"eclair" } }, { v:"L'ennui", art:{ c:"brume", f:"dort", a:"nuage" } },
        { v:"Les grandes quantités", art:{ c:"sable", a:"repas" } }, { v:"Les repas avec les autres", art:{ c:"sauge", a:"verre" } },
        { v:"La fatigue", art:{ c:"brume", f:"dort" } }, { v:"La culpabilité", art:{ c:"lavande", f:"tendu" } },
        { v:"Trouver le temps des séances", art:{ c:"sauge", a:"casque" } }, { v:AUCUN, seul:true, art:{ c:"sauge", f:"joie" } } ] },
    { cle:"fin", type:"fin" }
  ];

  const CONSEILS = {
    [NET]: { art:{ c:"sauge", f:"joie", a:"oiseau" }, titre:"quelque chose a vraiment bougé.", seances:[9, 7],
      textes:["C'est vous qui l'avez fait, une séance après l'autre.",
              "Il y aura peut-être des jours moins faciles. Ils n'effacent rien. Gardez simplement votre moment d'écoute, c'est lui qui installe le changement."] },
    [DOUX]: { art:{ c:"brume", f:"joie", a:"feuille" }, titre:"ça avance, à votre rythme.", seances:[9, 7],
      textes:["Les premiers changements sont souvent discrets : une envie qui passe plus vite, une assiette qu'on ne finit pas.",
              "Notez-les quand ils arrivent. Et continuez, une séance par jour : chaque écoute s'ajoute à la précédente."] },
    [RIEN]: { art:{ c:"sable", f:"calme", a:"bulle" }, titre:"merci de l'avoir dit.", seances:[4],
      textes:["Ce n'est pas un échec. Le changement vient avec la répétition, et il n'arrive pas au même moment pour tout le monde.",
              "Écoutez au calme, avec un casque, sans rien faire d'autre en même temps. Vous n'avez pas besoin de vous sentir « partir » : si vous entendez la voix, la séance fait son travail."] },
    [DUR]: { art:{ c:"peche", f:"calme", a:"coeur" }, titre:"on va simplifier.", seances:[1],
      textes:["Manquer des jours n'annule pas ceux que vous avez faits. Reprenez là où vous en étiez. Si vous ne savez plus, repartez du jour 1.",
              "Choisissez un moment qui existe déjà dans votre journée, par exemple juste avant de dormir, et gardez toujours le même. Vingt minutes, un casque, c'est tout."] },
    [PAS_COMMENCE]: { art:{ c:"lavande", f:"calme", a:"lune" }, titre:"le bon moment, ça peut être ce soir.", seances:[1],
      textes:["Vous n'avez rien à préparer, et rien à vous interdire avant de commencer.",
              "Vingt minutes, un casque, un endroit calme. La première séance vous attend."] }
  };

  window.SUIVI = {
    programme: "poids",
    cours: "https://app.hypnotyse.com/school/course/perte-poids",
    whatsappTexte: "Bonjour Nicolas, je viens de remplir mon bilan du programme Perte de poids.",
    sante: "Ce programme ne remplace pas un avis médical. Si votre rapport à la nourriture vous fait souffrir, ou si vous avez un doute sur votre santé, parlez-en à votre médecin.",
    questions, seances: SEANCES,
    preparer: a => { if (a.statut === PAS_COMMENCE) { a.seances = "Aucune"; delete a.moments; delete a.progres; } },
    conseils: (r, jour) => {
      const c = CONSEILS[r.statut], debut = r.statut === PAS_COMMENCE, moments = debut ? [] : r.moments || [];
      const faites = jour >= 21 ? 21 : jour >= 14 ? 14 : 7;
      const accessible = l => l.find(n => n <= faites);
      const precis = PAR_MOMENT.find(([m]) => moments.includes(m));
      const notes = [];
      if (moments.includes("Trouver le temps des séances") && r.statut !== DUR)
        notes.push("<b>Le temps vous manque ?</b> Gardez toujours le même créneau, par exemple le soir au lit. Une séance régulière compte plus qu'une séance parfaite.");
      if (jour >= 21 && !debut)
        notes.push("<b>Et maintenant ?</b> Reprenez le programme au jour 1, à votre rythme. Le deuxième passage ne repart pas de zéro, il consolide ce que le premier a installé.");
      return { art: c.art, titre: c.titre, textes: c.textes, notes,
        titreSeances: debut ? "Votre première séance" : r.statut === DUR ? "Pour reprendre en douceur" : "À réécouter, en plus de votre séance du jour",
        seances: [accessible(c.seances), precis && r.statut !== DUR ? accessible(precis[1]) : null].filter(Boolean),
        liens: jour >= 21 && !debut ? [["Partager votre avis sur Trustpilot, quel qu'il soit", "https://fr.trustpilot.com/review/hypnotyse.com"]] : [] };
    }
  };
})();
