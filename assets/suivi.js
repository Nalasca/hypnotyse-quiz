/* ============================================================
   Moteur commun des bilans d'étape (clientes, tous programmes).
   Lit window.SUIVI, défini par <programme>/suivi/suivi.js.

   Adresse : /<programme>/suivi?j=7 (j = jour du programme, facultatif).
   Enregistrement : RPC bilan_submit (table bilans), puis alerte Telegram à
   Nicolas par la fonction Edge alertes-telegram.
   Hors de hypnotyse.com, rien n'est enregistré, sauf avec ?reel=1.

   SUIVI = { programme, cours, whatsappTexte, questions, sante, seances,
             preparer(answers), conseils(reponses, jour) }
   conseils renvoie { art, titre, textes, seances, notes, titreSeances, liens }.
   ============================================================ */
(function(){
  const SUPABASE_URL = "https://ydyogdzwdudmuzbpsozz.supabase.co";
  const SUPABASE_KEY = "sb_publishable_W8FTMb_XDkEKO4XbRRB7CQ_YJEURUS-";
  const S = window.SUIVI;
  const WHATSAPP = "https://wa.me/33615127199?text=";

  const params = new URLSearchParams(location.search);
  const APERCU = !/(^|\.)hypnotyse\.com$/.test(location.hostname) && !params.has("reel");
  const numero = /^\d{1,3}$/.test(params.get("j") || "") ? Number(params.get("j")) : null;
  const jour = numero === null ? "libre" : "j" + numero;

  const app = document.getElementById("app"), fill = document.getElementById("progressFill"),
        label = document.getElementById("progressLabel"), retour = document.getElementById("btnBack");
  const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() :
    "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random()*16|0; return (c==="x"?r:(r&3|8)).toString(16); });

  const reponses = {};
  const id = uuid();          /* un même envoi répété garde le même identifiant : pas de doublon */
  let i = 0;
  const visibles = () => S.questions.filter(q => !q.si || q.si(reponses));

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
    if (S.preparer) S.preparer(answers);
    try {
      const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/bilan_submit", {
        method: "POST", headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ p_id: id, p_fields: { program_id: S.programme, etape: jour, prenom, email, answers, page: location.pathname,
          source: params.has("reel") ? "test" : "form" } })
      });
      return res.ok && (await res.json()).ok === true;
    } catch (e) { return false; }
  }

  /* ---------- Réponse immédiate, selon la situation ---------- */
  function rendreConseils() {
    const c = S.conseils(reponses, numero), liste = [...new Set(c.seances)].filter(n => S.seances[n]);
    fill.style.width = "100%"; label.textContent = ""; retour.classList.remove("visible");
    window.scrollTo(0, 0);
    app.className = "screen rea";
    app.innerHTML = `<div class="art">${GALETS.perso(c.art)}</div>
      <h1>${esc(reponses.prenom)}, ${c.titre}</h1><div class="esp"></div>
      <div class="note"><p>${c.textes.join("</p><p>")}</p></div>
      ${(c.notes || []).map(n => `<div class="note lav"><p>${n}</p></div>`).join("")}
      <p class="groupe">${c.titreSeances || (liste.length > 1 ? "Les séances à écouter maintenant" : "La séance à écouter maintenant")}</p>
      <div class="opts list">${liste.map(n => `<a class="opt wide" href="${S.cours}/lecture/${S.seances[n][2]}">${GALETS.perso({ c:"lavande", a:"casque" })}<span><b>${S.seances[n][0]}</b><small>${S.seances[n][1]}</small></span></a>`).join("")}</div>
      <a class="btn" href="${WHATSAPP}${encodeURIComponent(S.whatsappTexte)}">Écrire à Nicolas sur WhatsApp</a>
      ${(c.liens || []).map(([t, u]) => `<p class="legal"><a href="${u}">${t}</a></p>`).join("")}
      <p class="legal">${reponses.rappel ? "C'est noté, Nicolas vous écrira. " : ""}${S.sante}</p>`;
  }

  if (APERCU) document.body.classList.add("apercu");
  rendre();
})();
