/* ============================================================
   Moteur de quiz Hypnotyse
   Générique : chaque quiz définit window.QUIZ (voir poids/quiz.js)
   puis charge ce fichier. QUIZ décrit les étapes, les champs
   promus en colonnes Supabase et les paramètres de redirection.
   Habillage : assets/quiz.css et assets/galets.js (univers Les galets).
   ============================================================ */

/* ---------- Config technique ---------- */
const SUPABASE_URL = "https://ydyogdzwdudmuzbpsozz.supabase.co";
const SUPABASE_KEY = "sb_publishable_W8FTMb_XDkEKO4XbRRB7CQ_YJEURUS-";
const SB_HEADERS = {
  "apikey": SUPABASE_KEY,
  "Content-Type": "application/json"
};

let CONFIG = {
  redirect_url_results: "https://app.hypnotyse.com/bilan-resultats",
  redirect_url_fallback: "https://www.hypnotyse.com",
  pixel_id: "",
  quiz_active: "true",
  webhook_url: ""
};

/* ---------- Session & tracking ---------- */
const params = new URLSearchParams(location.search);

/* Hors du domaine hypnotyse.com (aperçu Vercel, localhost), le quiz tourne en
   mode aperçu : rien n'est enregistré, rien n'est envoyé aux régies, et la fin
   du parcours affiche un écran au lieu de rediriger. Même règle pour GTM dans
   les index.html. ?reel=1 force l'enregistrement, pour un test de bout en bout. */
const APERCU = !/(^|\.)hypnotyse\.com$/.test(location.hostname) && !params.has("reel");

/* Identifiants de clic publicitaire. Captés depuis l'URL (la landing doit les
   transmettre au lien vers le quiz), persistés en localStorage pour survivre à
   un retour plus tard, enregistrés en base et poussés en dataLayer à la
   complétion. gbraid/wbraid remplacent gclid sur iOS et selon le consentement. */
const CLICK_IDS = ["fbclid", "gclid", "gbraid", "wbraid"];
const clickIds = {};
CLICK_IDS.forEach(k => {
  const fromUrl = params.get(k);
  if (fromUrl) localStorage.setItem("hy_" + k, fromUrl);
  const v = fromUrl || localStorage.getItem("hy_" + k);
  if (v) clickIds[k] = v;
});
const fbclid = clickIds.fbclid || null;

/* Consentement publicitaire, lu à chaque enregistrement depuis le cookie posé
   par le bandeau GTM (domaine .hypnotyse.com, partagé par tout le tunnel).
   null = aucun choix exprimé. Garde-fou pour n8n : ne pousser la CAPI Meta et
   les conversions hors ligne Google Ads que si true. */
function readConsentAds() {
  const m = document.cookie.match(/(?:^|;\s*)hy_consent=([^;]*)/);
  if (!m) return null;
  try { return !!JSON.parse(decodeURIComponent(m[1])).ads; } catch(e) { return null; }
}

/* Identifiant du pixel Meta (cookie _fbp), transmis uniquement si la publicité
   est acceptée : il améliore le rattachement des StartTrial envoyés par serveur. */
function readFbp() {
  if (readConsentAds() !== true) return null;
  const m = document.cookie.match(/(?:^|;\s*)_fbp=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : null;
}

const SESSION_STORAGE_KEY = "hy_quiz_session_" + QUIZ.type;
let sessionId = localStorage.getItem(SESSION_STORAGE_KEY);
let sessionCreated = !!sessionId;
if (!sessionId) {
  sessionId = (crypto.randomUUID) ? crypto.randomUUID() :
    "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
      const r = Math.random()*16|0; return (c==="x"?r:(r&0x3|0x8)).toString(16);
    });
}

const state = {
  answers: {},        // toutes les réponses brutes
  stepIndex: 0,
  quizStarted: false
};

/* Toute la persistance passe par la fonction RPC quiz_save (security definer) :
   la table quiz_sessions est fermée aux accès directs anonymes, et quiz_save
   fait un upsert, donc aucune sauvegarde n'est perdue même si une requête
   précédente a échoué. */
function sbSave(fields) {
  if (APERCU) return Promise.resolve({ ok: true });
  return fetch(SUPABASE_URL + "/rest/v1/rpc/quiz_save", {
    method: "POST",
    headers: SB_HEADERS,
    body: JSON.stringify({ p_id: sessionId, p_fields: fields }),
    keepalive: true
  });
}

/* Enregistre le contexte (quiz, tracking) une fois ; retente à chaque
   réponse tant que la requête n'a pas abouti. */
async function ensureSession() {
  if (sessionCreated) return;
  try {
    const res = await sbSave(Object.assign({
      quiz_type: QUIZ.type,
      utm_source: params.get("utm_source"),
      utm_medium: params.get("utm_medium"),
      utm_campaign: params.get("utm_campaign"),
      utm_content: params.get("utm_content"),
      landing_variant: params.get("lp") || null
    }, clickIds));
    if (res.ok) {
      sessionCreated = true;
      localStorage.setItem(SESSION_STORAGE_KEY, sessionId);
    }
  } catch(e) { /* silencieux, ne bloque jamais la personne */ }
}

/* Les identifiants de clic et le consentement repartent à chaque enregistrement :
   une session déjà présente en localStorage (visite précédente) doit tout de même
   recevoir l'attribution du nouveau clic, et le consentement peut changer en cours
   de route. quiz_save ignore les valeurs nulles, rien n'est jamais écrasé à vide. */
function saveProgress(extraFields) {
  const body = Object.assign({
    quiz_type: QUIZ.type,   /* répété : si le premier envoi échoue, la ligne reste rattachée au bon quiz */
    current_step: state.stepIndex,
    answers: state.answers,
    consent_ads: readConsentAds(),
    fbp: readFbp()
  }, clickIds, extraFields || {});
  try { sbSave(body).catch(() => {}); } catch(e) { /* silencieux */ }
}

/* ---------- Meta Pixel ---------- */
function initPixel(pixelId) {
  if (!pixelId || APERCU) return;
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
  n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
  document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', pixelId);
  fbq('track', 'PageView');
}
function trackQuizStart() {
  if (window.fbq) fbq('trackCustom', 'QuizStart', {}, { eventID: "qs_" + sessionId });
}
function trackLead() {
  if (window.fbq) fbq('track', 'Lead', {}, { eventID: sessionId });
}

/* ---------- dataLayer (GTM) ---------- */
/* Chaque événement ne part qu'une fois : le bouton Retour ne doit pas
   regonfler les compteurs de progression. */
const dlSent = new Set();
function dlPush(event, extra) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(Object.assign({
    event: event,
    quiz_type: QUIZ.type,
    session_id: sessionId
  }, extra || {}));
}
function dlPushOnce(event, extra) {
  if (dlSent.has(event)) return;
  dlSent.add(event);
  dlPush(event, extra);
}

/* Arrivée sur une question : start_quiz en Q2, puis q3, q4, ... */
function trackStepView(step) {
  if (!step.q || step.q < 2) return;
  if (step.q === 2) dlPushOnce("start_quiz", { question: 2 });
  else dlPushOnce("q" + step.q, { question: step.q });
}

/* ---------- Rendu ---------- */
const app = document.getElementById("app");
const fill = document.getElementById("progressFill");
const plabel = document.getElementById("progressLabel");
const btnBack = document.getElementById("btnBack");

function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"); }

/* Un texte d'étape peut être une fonction de l'état (ex. adapté à une réponse) */
function texte(v){ return typeof v === "function" ? v(state) : (v || ""); }

/* Contexte passé aux écrans personnalisés du quiz (réassurance, etc.) */
const ctx = { app, state, esc, next, config: CONFIG, galets: GALETS, optionsGrid };

document.getElementById("logoArt").innerHTML = GALETS.logo;

function render() {
  const step = QUIZ.steps[state.stepIndex];
  const pct = Math.round(((state.stepIndex+1)/QUIZ.steps.length)*100);
  fill.style.width = pct + "%";
  plabel.textContent = step.q ? (step.q + " / " + QUIZ.totalQuestions) : "";
  btnBack.classList.toggle("visible", state.stepIndex > 0 && step.type !== "email");
  app.className = "screen" + (step.rea ? " rea" : "");
  trackStepView(step);

  if (step.type === "single")   return renderSingle(step);
  if (step.type === "multi")    return renderMulti(step);
  if (step.type === "number")   return renderNumber(step);
  if (step.type === "scale")    return renderScale(step);
  if (step.type === "custom")   return step.render(ctx);
  if (step.type === "email")    return renderEmail();
}

function next(extraFields) {
  if (!state.quizStarted) { state.quizStarted = true; trackQuizStart(); }
  ensureSession();
  state.stepIndex++;
  saveProgress(extraFields);
  window.scrollTo(0,0);
  render();
}
btnBack.addEventListener("click", () => {
  if (state.stepIndex > 0) { state.stepIndex--; render(); }
});

/* Champs promus en colonnes : step.promote = true, et step.onAnswer(valeur, state)
   peut retourner des champs calculés supplémentaires (IMC, score, etc.) */
function promotedFields(step, value) {
  const promoted = {};
  if (step.promote) promoted[step.key] = Array.isArray(value) ? value.join(" | ") : value;
  if (step.onAnswer) Object.assign(promoted, step.onAnswer(value, state));
  return promoted;
}

/* ---------- En-tête commun d'une question ---------- */
function entete(step) {
  const sub = texte(step.sub);
  return `${step.art ? `<div class="art">${GALETS.perso(step.art)}</div>` : ""}
    <h1>${texte(step.title)}</h1>
    ${sub ? `<p class="sub">${sub}</p>` : `<div class="esp"></div>`}`;
}

/* ---------- Options ----------
   Une option est un texte, ou { v: valeur enregistrée, l: libellé affiché,
   t: précision, art: personnage, wide: pleine largeur, seul: exclusive }.
   Disposition de l'étape : "grid" (2 colonnes), "trio" (3) ou "list". */
function norm(o) { return typeof o === "object" ? o : { v: o }; }
function optionsGrid(box, options, layout, estChoisi, auClic) {
  box.className = "opts " + (layout || "list");
  options.map(norm).forEach(o => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "opt" + (o.wide || layout === "list" || !layout ? " wide" : "");
    b.dataset.v = o.v;
    b.innerHTML = `${o.art ? GALETS.perso(o.art) : ""}<span>${o.t ? `<b>${esc(o.l || o.v)}</b><small>${esc(o.t)}</small>` : esc(o.l || o.v)}</span>`;
    b.addEventListener("click", () => { auClic(o); maj(); });
    box.appendChild(b);
  });
  function maj() {
    box.querySelectorAll(".opt").forEach(b => {
      const on = estChoisi(b.dataset.v);
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  maj();
}

/* ---------- Choix unique ---------- */
function renderSingle(step) {
  app.innerHTML = `${entete(step)}<div id="opts"></div>`;
  let parti = false;   /* un double appui ne doit pas sauter une question */
  optionsGrid(document.getElementById("opts"), step.options, step.layout,
    v => state.answers[step.key] === v,
    o => {
      if (parti) return;
      parti = true;
      state.answers[step.key] = o.v;
      setTimeout(() => next(promotedFields(step, o.v)), 280);
    });
}

/* ---------- Choix multiple ---------- */
function renderMulti(step) {
  app.innerHTML = `${entete(step)}<div id="opts"></div>
    <button class="btn" id="btnNext" disabled>Continuer</button>`;
  const btnNext = document.getElementById("btnNext");
  const sel = new Set(state.answers[step.key] || []);
  const exclusives = step.options.map(norm).filter(o => o.seul).map(o => o.v);
  optionsGrid(document.getElementById("opts"), step.options, step.layout,
    v => sel.has(v),
    o => {
      if (sel.has(o.v)) sel.delete(o.v);
      else {
        /* « Aucun », « Jamais »... ne se combinent pas avec le reste */
        if (o.seul) sel.clear(); else exclusives.forEach(v => sel.delete(v));
        if (sel.size < step.max) sel.add(o.v);
      }
      btnNext.disabled = sel.size === 0;
    });
  btnNext.disabled = sel.size === 0;
  btnNext.addEventListener("click", () => {
    const arr = [...sel];
    state.answers[step.key] = arr;
    next(promotedFields(step, arr));
  });
}

/* ---------- Saisie numérique ---------- */
function renderNumber(step) {
  app.innerHTML = `${entete(step)}
    <div class="num-wrap">
      <input class="num-input" id="numInput" type="number" inputmode="${step.decimal ? "decimal":"numeric"}"
        ${step.decimal ? 'step="0.1"' : ''} placeholder="${step.placeholder}" value="${state.answers[step.key] ?? ""}">
      <span class="num-unit">${step.unit}</span>
    </div>
    <div class="hint" id="numHint"></div>
    <button class="btn" id="btnNext">Continuer</button>`;
  const input = document.getElementById("numInput");
  const hint = document.getElementById("numHint");
  input.focus();
  function validate() {
    const v = parseFloat(String(input.value).replace(",","."));
    if (isNaN(v)) { hint.textContent = ""; return null; }
    if (v < step.min || v > step.max) {
      hint.textContent = `Merci d'indiquer une valeur entre ${step.min} et ${step.max} ${step.unit}.`;
      return null;
    }
    const custom = step.validate ? step.validate(v, state) : null;
    if (custom) { hint.textContent = custom; return null; }
    hint.textContent = "";
    return v;
  }
  function submit() {
    const v = validate();
    if (v === null) { if(!input.value) hint.textContent = "Merci de renseigner ce champ."; return; }
    state.answers[step.key] = v;
    next(promotedFields(step, v));
  }
  input.addEventListener("input", validate);
  input.addEventListener("keydown", e => { if (e.key === "Enter") submit(); });
  document.getElementById("btnNext").addEventListener("click", submit);
}

/* ---------- Échelle 1-5 ---------- */
function renderScale(step) {
  app.innerHTML = `<p class="amorce">Est-ce que cette phrase vous ressemble ?</p>${entete(step)}
    <div class="scale" id="scale"></div>
    <div class="scale-legend"><span>Pas du tout</span><span>Totalement</span></div>`;
  const box = document.getElementById("scale");
  let parti = false;
  for (let i=1; i<=5; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = i;
    if (state.answers[step.key] === i) b.classList.add("on");
    b.addEventListener("click", () => {
      if (parti) return;
      parti = true;
      box.querySelectorAll("button").forEach(x => x.classList.remove("on"));
      b.classList.add("on");
      state.answers[step.key] = i;
      setTimeout(() => next(promotedFields(step, i)), 300);
    });
    box.appendChild(b);
  }
}

/* ---------- Email + redirection vers les résultats ---------- */
function renderEmail() {
  fill.style.width = "97%";
  plabel.textContent = "";
  /* Un aperçu du profil avant de demander l'email : la personne voit que son
     bilan existe vraiment, ce qui rend l'échange plus juste. */
  const teaser = QUIZ.emailTeaser ? QUIZ.emailTeaser(state) : "";
  app.innerHTML = `
    <h1>Votre bilan est prêt. Où souhaitez-vous le recevoir ?</h1>
    <p class="sub">Votre profil complet et votre programme recommandé vous attendent sur la page suivante.</p>
    ${teaser}
    <div class="field"><label for="fPrenom">Votre prénom</label>
      <input id="fPrenom" type="text" autocomplete="given-name" placeholder="Marie"></div>
    <div class="field"><label for="fEmail">Votre adresse email</label>
      <input id="fEmail" type="email" autocomplete="email" inputmode="email" placeholder="marie@exemple.fr"></div>
    <label class="consent"><input type="checkbox" id="fConsent">
      <span>J'accepte de recevoir mes résultats et les informations relatives au programme par email.</span></label>
    <div class="hint" id="formHint"></div>
    <button class="btn" id="btnNext">Découvrir mes résultats</button>
    <p class="legal">Vos données restent confidentielles et ne sont jamais partagées. L'autohypnose est déconseillée aux personnes diagnostiquées avec des troubles psychotiques ou de schizophrénie. Hypnotyse ne remplace pas un avis médical.${QUIZ.legal ? " " + QUIZ.legal : ""}</p>`;
  const hint = document.getElementById("formHint");
  document.getElementById("btnNext").addEventListener("click", () => {
    const prenom = document.getElementById("fPrenom").value.trim();
    const email = document.getElementById("fEmail").value.trim();
    const consent = document.getElementById("fConsent").checked;
    if (!prenom) { hint.textContent = "Merci d'indiquer votre prénom."; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { hint.textContent = "Merci d'indiquer une adresse email valide."; return; }
    if (!consent) { hint.textContent = "Merci de cocher la case pour recevoir vos résultats."; return; }
    hint.textContent = "";
    const btn = document.getElementById("btnNext");
    btn.disabled = true; btn.textContent = "Préparation de vos résultats…";

    state.answers.prenom = prenom; state.answers.email = email;

    /* URL de résultats : clé spécifique au quiz si présente, sinon clé globale.
       Seuls sid, prenom et fbclid passent dans l'URL : la page de résultats
       récupère les réponses via la RPC quiz_get(sid). */
    /* Test A/B de la page de résultats, piloté depuis quiz_config sans
       redéploiement : redirect_url_results_<type>_b donne l'URL de la variante B,
       ab_resultats_<type> la part de trafic qui y part (0 à 100). Sans ces clés,
       tout le monde va sur la page habituelle. La variante se retrouve ensuite
       dans redirect_url (colonne et webhook) et dans funnel_events. */
    const baseA = CONFIG["redirect_url_results_" + QUIZ.type] || QUIZ.resultsUrl || CONFIG.redirect_url_results;
    const baseB = CONFIG["redirect_url_results_" + QUIZ.type + "_b"];
    const partB = Number(CONFIG["ab_resultats_" + QUIZ.type]) || 0;
    const variante = (baseB && partB > 0 && Math.random() * 100 < partB) ? "B" : "A";
    const base = variante === "B" ? baseB : baseA;
    const r = new URLSearchParams({ sid: sessionId, prenom: prenom });
    if (fbclid) r.set("fbclid", fbclid);
    const target = base + "?" + r.toString();

    trackLead();
    dlPush("quiz_complete", Object.assign({ email: email, prenom: prenom, variante_resultats: variante }, clickIds));
    if (!APERCU) try {
      fetch(SUPABASE_URL + "/rest/v1/rpc/funnel_track", {
        method: "POST", headers: SB_HEADERS, keepalive: true,
        body: JSON.stringify({ p_sid: sessionId, p_event: "results_redirect", p_page: "quiz_" + QUIZ.type, p_variant: variante, p_meta: {} })
      }).catch(() => {});
    } catch(e) {}
    /* completed_at déclenche côté Supabase le webhook (table quiz_config, clé webhook_url)
       qui reçoit toute la ligne, redirect_url comprise */
    saveProgress(Object.assign({
      prenom, email,
      redirect_url: target,
      completed_at: new Date().toISOString()
    }, QUIZ.completionFields(state)));

    /* Le quiz est terminé : on libère la session locale. Sans cela, un nouveau
       passage depuis le même navigateur réutiliserait le même identifiant,
       écraserait les réponses précédentes, et le webhook de complétion ne
       partirait pas (il ne se déclenche que quand completed_at passe de vide
       à rempli). Chaque parcours terminé doit produire sa propre ligne. */
    try { localStorage.removeItem(SESSION_STORAGE_KEY); } catch(e) {}

    renderProcessing(target, prenom);
  });
}

/* ---------- Écran de processing avant la redirection ----------
   Un galet qui respire et une seule étape affichée à la fois, chacune
   remplaçant la précédente au même endroit. */
function renderProcessing(target, prenom) {
  const steps = QUIZ.processingSteps;
  const DURATION = 3400;
  document.body.classList.add("processing");
  window.scrollTo(0,0);
  app.className = "screen";
  app.innerHTML = `
    <div class="proc">
      ${GALETS.souffle()}
      <h1>${esc(prenom)}, on prépare votre bilan</h1>
      <p class="sub">Quelques secondes…</p>
      <div class="proc-bar"><i id="procBar"></i></div>
      <div class="proc-stage" id="procStage" aria-live="polite"></div>
    </div>`;
  const bar = document.getElementById("procBar");
  const stage = document.getElementById("procStage");
  let courante = -1;

  function afficher(i) {
    stage.innerHTML = `<div class="proc-step" id="procStep"><i>✓</i><span>${steps[i]}</span></div>`;
  }

  const t0 = performance.now();
  function frame(now) {
    const t = Math.max(0, Math.min(1, (now - t0) / DURATION));
    const eased = 1 - Math.pow(1 - t, 1.6);
    bar.style.width = (eased * 100) + "%";
    const seg = eased * steps.length;
    const i = Math.min(steps.length - 1, Math.floor(seg));
    if (i !== courante) { courante = i; afficher(i); }
    /* En fin de créneau, l'étape se coche avant d'être remplacée */
    document.getElementById("procStep").classList.toggle("done", seg - i > 0.55);

    if (t < 1) requestAnimationFrame(frame);
    else setTimeout(() => { if (APERCU) finApercu(target); else location.href = target; }, 350);
  }
  requestAnimationFrame(frame);
}

function finApercu(target) {
  document.body.classList.remove("processing");
  plabel.textContent = "";
  fill.style.width = "100%";
  app.innerHTML = `<div class="art">${GALETS.perso({ c:"sauge", f:"joie" })}</div>
    <h1>Fin de l'aperçu</h1>
    <p class="sub">Rien n'a été enregistré. En ligne, la personne arriverait maintenant sur cette page :</p>
    <div class="note"><p>${esc(target.split("?")[0])}</p></div>
    <button class="btn" id="btnNext">Recommencer</button>`;
  document.getElementById("btnNext").addEventListener("click", () => location.reload());
}

/* ---------- Init : chargement config puis démarrage ---------- */
(async function init(){
  /* La première question n'attend pas la configuration plus de 1,5 s : sur un
     réseau lent, elle finit d'arriver pendant le quiz, bien avant la redirection. */
  const chargement = fetch(SUPABASE_URL + "/rest/v1/quiz_config?select=key,value", { headers: SB_HEADERS })
    .then(res => res.ok ? res.json() : [])
    .then(rows => rows.forEach(row => { CONFIG[row.key] = row.value; }))
    .catch(() => { /* on garde les valeurs par défaut */ });
  await Promise.race([chargement, new Promise(r => setTimeout(r, 1500))]);

  if (CONFIG.quiz_active === "false") {
    app.className = "center-msg";
    app.innerHTML = `<div class="art">${GALETS.perso({ c:"lavande", f:"dort", a:"zzz" })}</div><h1>Le bilan est momentanément indisponible</h1><p class="sub">Revenez dans quelques instants.</p>`;
    return;
  }
  initPixel(CONFIG.pixel_id);
  if (APERCU) document.body.classList.add("apercu");
  render();
})();
