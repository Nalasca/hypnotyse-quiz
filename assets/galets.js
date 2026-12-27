/* ============================================================
   Univers « Les galets » : personnages et accessoires des quiz.
   Chargé avant quiz.js et engine.js. Expose window.GALETS :

     GALETS.perso({ c:"lavande", f:"dort", a:"lune" })
       c = couleur (sauge, lavande, peche, brume, sable)
       f = visage  (calme, dort, tendu, envie, joie, triste)
       a = accessoire posé en haut à droite (voir ACCESSOIRES)
     GALETS.pile(n)        pile de 1 à 4 galets
     GALETS.groupe()       plusieurs galets côte à côte
     GALETS.souffle()      galet qui respire, avec l'onde
     GALETS.silhouette("V") silhouettes V X I A H O
   ============================================================ */
(function(){
  const INK = "#1D2321";
  const COULEURS = { sauge:"#BCD9C5", lavande:"#CEC7EF", peche:"#F4C9B5", brume:"#BFD4E8", sable:"#EAD9C2", blanc:"#FFFFFF" };

  /* ---------- Corps et visages (repère 120 x 100) ---------- */
  const CORPS = `<ellipse cx="62" cy="93" rx="36" ry="4" fill="${INK}" opacity=".07"/>
    <path d="M17 60C14 37 38 19 64 19c28 0 47 16 45 39-2 22-22 32-48 32-27 0-41-9-44-30z" fill="currentColor"/>
    <ellipse cx="45" cy="35" rx="15" ry="5.5" transform="rotate(-14 45 35)" fill="#fff" opacity=".38"/>`;
  const trait = d => `<g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
  const JOUES = `<circle cx="42" cy="67" r="4.5" fill="#EE9C88" opacity=".55"/><circle cx="87" cy="67" r="4.5" fill="#EE9C88" opacity=".55"/>`;
  const VISAGES = {
    calme: trait(`<path d="M45 57q6 6 12 0"/><path d="M71 57q6 6 12 0"/><path d="M58 68q6 5 12 0"/>`) + JOUES,
    dort:  trait(`<path d="M45 59q6-5 12 0"/><path d="M71 59q6-5 12 0"/><path d="M61 70h6"/>`),
    tendu: trait(`<path d="M46 55l9 3"/><path d="M82 55l-9 3"/><path d="M56 71q3-3 6 0t6 0t6 0"/>`)
           + `<path d="M96 30c3 5 5 8 5 11a5 5 0 0 1-10 0c0-3 2-6 5-11z" fill="#9CC3E6"/>`,
    envie: trait(`<circle cx="50" cy="57" r="3" fill="${INK}"/><circle cx="78" cy="57" r="3" fill="${INK}"/><path d="M58 70q6-2 12 0"/>`),
    joie:  trait(`<path d="M45 59q6-7 12 0"/><path d="M71 59q6-7 12 0"/><path d="M56 66q8 10 16 0z" fill="#fff"/>`) + JOUES,
    triste:trait(`<path d="M45 56q6 5 12 0"/><path d="M71 56q6 5 12 0"/><path d="M58 72q6-5 12 0"/>`)
  };

  /* ---------- Accessoires (repère 40 x 40) ---------- */
  const l = (d, c, w) => `<path d="${d}" fill="none" stroke="${c || INK}" stroke-width="${w || 2.6}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ACCESSOIRES = {
    lune:   `<path d="M27 6a15 15 0 1 0 8 25A13 13 0 0 1 27 6z" fill="#F5C66B"/>`,
    soleil: `<circle cx="20" cy="20" r="9" fill="#F5C66B"/>` + l("M20 3v4M20 33v4M3 20h4M33 20h4M8 8l3 3M29 29l3 3M8 32l3-3M29 11l3-3", "#F5C66B", 3),
    coeur:  `<path d="M20 34C8 26 4 20 4 14a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 6-4 12-16 20z" fill="#EE9C88"/>`,
    eclair: `<path d="M23 3L8 23h10l-3 14 17-21H21z" fill="#F5C66B"/>`,
    nuage:  `<path d="M11 31a8 8 0 0 1-1-16 11 11 0 0 1 21-1 8.500 8.500 0 0 1-1 17z" fill="#C9D3DC"/>`,
    goutte: `<path d="M20 4c7 10 11 16 11 21a11 11 0 0 1-22 0c0-5 4-11 11-21z" fill="#9CC3E6"/>`,
    zzz:    l("M7 24h10L7 35h10", "#8E84C9", 3) + l("M22 6h12L22 19h12", "#8E84C9", 3),
    biscuit:`<circle cx="20" cy="20" r="15" fill="#D9A979"/><circle cx="14" cy="15" r="2.600" fill="#7A5236"/><circle cx="25" cy="13" r="2.600" fill="#7A5236"/><circle cx="21" cy="23" r="2.600" fill="#7A5236"/><circle cx="12" cy="25" r="2.200" fill="#7A5236"/><circle cx="29" cy="25" r="2.200" fill="#7A5236"/>`,
    tshirt: `<path d="M13 6L3 13l5 8 4-2v16h16V19l4 2 5-8-10-7c-2 4-12 4-14 0z" fill="#A79CE0"/>`,
    bulle:  `<path d="M6 6h28a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H20l-8 7v-7H6a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z" fill="#9CC3E6"/><g fill="#fff"><circle cx="13" cy="17" r="2.200"/><circle cx="20" cy="17" r="2.200"/><circle cx="27" cy="17" r="2.200"/></g>`,
    spirale:l("M21 20c0-3-5-3-5 1 0 6 11 6 11-2 0-9-17-9-17 3 0 13 24 13 24-4", "#E58E76", 3),
    interro:l("M13 13c0-9 15-9 15 1 0 6-7 6-7 12", "#8E84C9", 4) + `<circle cx="21" cy="33" r="2.700" fill="#8E84C9"/>`,
    pomme:  `<path d="M20 13c-10-6-17 2-15 11 2 8 8 14 15 10 7 4 13-2 15-10 2-9-5-17-15-11z" fill="#8CC3A2"/>` + l("M20 13c0-4 2-7 5-9", "#7A5236", 2.600),
    reveil: `<circle cx="20" cy="22" r="13" fill="#9CC3E6"/><circle cx="20" cy="22" r="9.500" fill="#fff"/>` + l("M20 16v6l4 3") + l("M6 10l5-5M34 10l-5-5", "#6F9CC4", 3.400),
    /* tabac */
    cigarette: `<g transform="rotate(-24 20 26)"><rect x="1" y="22" width="26" height="9" rx="2" fill="#F3F1EC" stroke="#AEB6B1" stroke-width="1.500"/><rect x="26" y="21.500" width="13" height="10" rx="2" fill="#E3A97E"/><rect x="0" y="21.500" width="6" height="10" rx="2" fill="#EE7B5C"/></g>` + l("M9 23c-5-5 4-8 0-14-1-2 0-4 1-6", "#AEB9B3", 3),
    rouler: `<path d="M6 10h28v22a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" fill="#C99A6B"/><path d="M6 10l3-6h22l3 6v6H6z" fill="#A97B50"/><path d="M20 20c6 3 6 9 0 12-6-3-6-9 0-12z" fill="#8CC3A2"/>`,
    vapoteuse: `<rect x="15" y="14" width="11" height="24" rx="4" fill="#8E84C9"/><rect x="18" y="8" width="5" height="7" rx="1.500" fill="${INK}"/><circle cx="20.500" cy="23" r="2.200" fill="#fff"/><path d="M27 10a5 5 0 0 1 1-9 6 6 0 0 1 9 6 3 3 0 0 1-3 3z" fill="#C9D3DC"/>`,
    cafe:   `<path d="M6 15h22v10a9 9 0 0 1-9 9h-4a9 9 0 0 1-9-9z" fill="#E58E76"/>` + l("M28 18h3a4 4 0 0 1 0 9h-3", "#E58E76", 3) + l("M13 10c-2-3 2-4 0-7M21 10c-2-3 2-4 0-7", "#C2CBC6", 2.400),
    repas:  `<circle cx="21" cy="22" r="14" fill="#DCE7F2"/><circle cx="21" cy="22" r="8.500" fill="#fff"/>` + l("M4 5v9M4 14v21M1.500 5v6a2.500 2.500 0 0 0 5 0V5", INK, 2),
    verre:  `<path d="M6 6h28L22 21v11h6v3H12v-3h6V21z" fill="#DCE7F2"/><path d="M11 11h18l-9 9z" fill="#EE9C88"/>`,
    voiture:`<path d="M4 23c0-3 2-4 5-4l4-8h14l5 8c3 0 5 2 5 5v6H4z" fill="#8CC3A2"/><path d="M15 14h4v5h-6zM22 14h4l3 5h-7z" fill="#fff"/><circle cx="12" cy="31" r="4" fill="${INK}"/><circle cx="29" cy="31" r="4" fill="${INK}"/>`,
    tel:    `<rect x="10" y="3" width="20" height="34" rx="4.500" fill="${INK}"/><rect x="13" y="7" width="14" height="24" rx="1.500" fill="#BFD4E8"/>`,
    piece:  `<circle cx="20" cy="20" r="15" fill="#F5C66B"/><circle cx="20" cy="20" r="11" fill="none" stroke="#fff" stroke-width="1.500" opacity=".7"/>` + l("M25.500 15a6.500 6.500 0 1 0 0 10M12 18.500h9M12 22h8", "#8A6418", 2.300),
    souffle:l("M4 14h18a5 5 0 1 0-5-5M4 21h27a5 5 0 1 1-5 5M4 28h13a4 4 0 1 1-4 4", "#7FB6D9", 3),
    famille:`<path d="M2 30c0-9 6-14 13-14s12 5 12 13-6 8-13 8S2 35 2 30z" fill="#BFD4E8"/><path d="M20 32c0-6 4-9 9-9s9 3 9 8-4 6-9 6-9-1-9-5z" fill="#F4C9B5"/>` + l("M9 27q2 2 4 0M17 27q2 2 4 0M26 31q1.500 1.500 3 0M32 31q1.500 1.500 3 0", INK, 1.800),
    oiseau: l("M4 18c5-7 11-6 15 2 4-8 11-9 16-3", "#7FB89A", 3.600),
    interdit:`<circle cx="20" cy="20" r="15" fill="#fff" stroke="#EE7B5C" stroke-width="4"/><rect x="11" y="18" width="18" height="4.500" rx="1" fill="${INK}"/>` + l("M9.500 9.500l21 21", "#EE7B5C", 4),
    thermo: `<rect x="16" y="3" width="8" height="24" rx="4" fill="#DCE7F2"/><circle cx="20" cy="30" r="7" fill="#EE7B5C"/><rect x="18.500" y="12" width="3" height="16" rx="1.500" fill="#EE7B5C"/>`,
    patch:  `<g transform="rotate(-35 20 20)"><rect x="2" y="13" width="36" height="14" rx="7" fill="#E3B48C"/><rect x="13" y="13" width="14" height="14" fill="#F3D9BF"/><g fill="#B98B66"><circle cx="17" cy="17.500" r="1.300"/><circle cx="23" cy="17.500" r="1.300"/><circle cx="17" cy="22.500" r="1.300"/><circle cx="23" cy="22.500" r="1.300"/></g></g>`,
    croix:  `<rect x="4" y="4" width="32" height="32" rx="9" fill="#8CC3A2"/><path d="M17 11h6v6h6v6h-6v6h-6v-6h-6v-6h6z" fill="#fff"/>`,
    stop:   `<path d="M13 4h14l9 9v14l-9 9H13l-9-9V13z" fill="#EE7B5C"/>` + l("M12 20h16", "#fff", 4.500),
    feuille:`<path d="M6 34C4 16 16 5 35 5c1 19-9 30-25 27z" fill="#8CC3A2"/>` + l("M6 35c4-9 10-15 18-20", "#5E9C78", 2.400),
    balance:`<rect x="4" y="8" width="32" height="28" rx="8" fill="#BFD4E8"/><path d="M11 21a9 9 0 0 1 18 0z" fill="#fff"/>` + l("M20 21l4-6", "#EE7B5C", 2.400)
  };

  function svg(vb, contenu, cls) {
    return `<svg viewBox="${vb}" aria-hidden="true"${cls ? ` class="${cls}"` : ""}>${contenu}</svg>`;
  }
  const corps = (c, f, x, y, w, h) =>
    `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 120 100"><g style="color:${COULEURS[c] || COULEURS.sauge}">${CORPS}</g>${f ? VISAGES[f] : ""}</svg>`;
  const acc = (a, x, y, s) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 40 40">${ACCESSOIRES[a]}</svg>`;

  function perso(o) {
    o = o || {};
    if (o.pile) return pile(o.pile);
    if (o.silhouette) return silhouette(o.silhouette);
    if (o.a === "tv") return svg("0 0 120 100",
      `<rect x="18" y="8" width="84" height="50" rx="10" fill="#DCE7F2"/><rect x="26" y="16" width="68" height="34" rx="6" fill="#fff" opacity=".5"/>` + corps(o.c, o.f || "envie", 22, 34, 76, 64));
    if (o.a === "casque") return svg("0 0 120 100", corps(o.c, o.f || "calme", 14, 18, 92, 78)
      + `<svg x="14" y="18" width="92" height="78" viewBox="0 0 120 100"><path d="M27 52C27 16 95 16 95 52" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><rect x="17" y="46" width="15" height="24" rx="6" fill="${INK}"/><rect x="90" y="46" width="15" height="24" rx="6" fill="${INK}"/></svg>`);
    if (!o.a) return svg("0 0 120 100", corps(o.c, o.f || "calme", 14, 14, 92, 78));
    return svg("0 0 120 100", corps(o.c, o.f || "calme", 6, 22, 88, 74) + acc(o.a, 82, 3, 35));
  }

  /* Pile de galets : plus elle est haute, plus la durée est longue */
  function pile(n) {
    const g = [["sable",64],["brume",54],["sauge",45],["lavande",37]].slice(0, n);
    let y = 98, s = "";
    g.forEach(([c, w], i) => {
      const h = w * 100 / 120;
      y -= h * (i ? .68 : .97);
      s += corps(c, i === g.length - 1 ? "calme" : null, 60 - w / 2, y, w, h);
    });
    return svg("-15 -34 150 134", s, "pile");
  }

  function groupe() {
    return svg("0 0 240 110",
      corps("sable","calme",2,46,72,60) + corps("lavande","dort",168,44,72,60)
      + corps("brume","joie",44,18,78,65) + corps("peche","calme",122,16,78,65)
      + corps("sauge","calme",74,38,92,77), "large");
  }

  function souffle(c, f) {
    return svg("0 0 220 170",
      `<g class="onde" fill="none" stroke="#2E7D5E" stroke-width="2"><ellipse cx="110" cy="143" rx="44" ry="9" opacity=".55"/><ellipse cx="110" cy="143" rx="70" ry="14" opacity=".3"/><ellipse cx="110" cy="143" rx="96" ry="19" opacity=".15"/></g>`
      + `<g class="galet">${corps(c || "sauge", f || "calme", 50, 22, 120, 100)}</g>`, "souffle");
  }

  /* Silhouettes neutres : seules les largeurs épaules / taille / hanches changent */
  function silhouette(k) {
    const [e, t, h, c] = { V:[34,21,20,"brume"], X:[31,17,31,"lavande"], I:[21,17,20,"sable"],
                           A:[21,20,34,"sauge"], H:[29,27,29,"brume"], O:[31,43,33,"peche"] }[k];
    const x = v => 60 + v, nx = v => 60 - v;
    /* « O » : un ventre rond plutôt qu'une taille */
    const torse = k === "O"
      ? "M36 38 Q29 40 26 48 C18 62 16 74 18 86 C20 102 32 114 46 114 H74 C88 114 100 102 102 86 C104 74 102 62 94 48 Q91 40 84 38 Q60 34 36 38 Z"
      : `M${nx(e - 7)} 36 Q${nx(e)} 37 ${nx(e)} 46 C${nx(e)} 60 ${nx(t)} 64 ${nx(t)} 76 C${nx(t)} 88 ${nx(h)} 90 ${nx(h)} 104 Q${nx(h)} 114 ${nx(h - 9)} 114 H${x(h - 9)} Q${x(h)} 114 ${x(h)} 104 C${x(h)} 90 ${x(t)} 88 ${x(t)} 76 C${x(t)} 64 ${x(e)} 60 ${x(e)} 46 Q${x(e)} 37 ${x(e - 7)} 36 Z`;
    return svg("0 0 120 124",
      `<ellipse cx="60" cy="119" rx="34" ry="3.500" fill="${INK}" opacity=".07"/><path d="${torse}" fill="${COULEURS[c]}"/>`
      + `<path d="M${nx(e - 9)} 46 Q${nx(e - 12)} 42 ${nx(e - 18)} 42" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45"/>`
      + corps(c, "calme", 37, -4, 46, 40), "silhouette");
  }

  const logo = svg("0 0 120 100", corps("sauge", "calme", 0, 0, 120, 100));

  window.GALETS = { perso, pile, groupe, souffle, silhouette, logo, accessoires: Object.keys(ACCESSOIRES) };
})();
