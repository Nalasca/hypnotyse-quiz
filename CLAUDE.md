# Brief : Quiz diagnostic Hypnotyse (diag.hypnotyse.com)

Contexte de passation pour Claude (Cowork / Claude Code). Ce fichier contient tout le contexte du chantier démarré sur claude.ai.

## Le projet

Hypnotyse (www.hypnotyse.com) vend des programmes d'autohypnose audio (créés par Didier Cantié, infirmier anesthésiste et hypnothérapeute) à des femmes de 40 à 65 ans en difficulté avec l'alimentation émotionnelle. Nouveau modèle : abonnement avec 7 jours d'essai gratuit (carte capturée à J0, prélèvement à J8), 29€/mois ou 108€/an (présenté 9€/mois). Tunnel : Meta Ad → LP Systeme.io → quiz diag.hypnotyse.com → page de vente personnalisée app.hypnotyse.com (Systeme.io) → commande.

Ce quiz remplace l'ancien formulaire Tally. Objectifs : s'affranchir de l'abonnement Tally, sauvegarde progressive des réponses, tracking propre, personnalisation de la page de vente via paramètres URL.

## État du chantier

- [x] Tables Supabase créées (projet `hypnotyse`, id `ydyogdzwdudmuzbpsozz`, eu-west-1)
- [x] Repo GitHub `Nalasca/hypnotyse-quiz` (push SSH), le quiz vit sur `/poids` (futurs quiz : tabac/, sommeil/...)
- [x] Code découpé : `assets/styles.css` + `assets/engine.js` (moteur générique) + `poids/quiz.js` (questions et calculs) + `poids/index.html` (coquille)
- [x] Question Femme/Homme en Q2, poids d'équilibre par formule de Lorentz selon le sexe, textes R3 adaptés
- [x] Persistance via RPC `quiz_save` (upsert security definer), testée de bout en bout
- [x] Trigger webhook à la complétion (pg_net), testé : POST de la ligne complète (redirect_url comprise) vers `webhook_url` de `quiz_config`
- [ ] Import du repo dans Vercel + domaine diag.hypnotyse.com (CNAME `diag` → cname.vercel-dns.com chez l'hébergeur DNS, pas de Cloudflare)
- [ ] Renseigner `pixel_id` et `webhook_url` dans la table `quiz_config`
- [ ] Brancher les vraies images silhouettes morphotypes (CDN Systeme.io, actuellement badges lettres V X I A H O)
- [ ] Créer la page de vente personnalisée sur app.hypnotyse.com qui lit les paramètres URL
- [ ] Webhook n8n : recevoir le POST de complétion, créer/mettre à jour le contact dans Systeme.io (tag quiz_complete)

## Supabase

- URL : https://ydyogdzwdudmuzbpsozz.supabase.co
- Clé publique (exposable côté navigateur) : sb_publishable_W8FTMb_XDkEKO4XbRRB7CQ_YJEURUS- (header `apikey` seul, jamais en `Authorization: Bearer`)
- Table `quiz_config` : clé/valeur, lecture publique, écriture dashboard uniquement. Clés : redirect_url_results, redirect_url_fallback, pixel_id, quiz_active, webhook_url, repondants_poids (nombre affiché sur l'écran R3, formaté à la française à l'affichage ; vide ou non numérique retombe sur 3045). Le moteur cherche aussi `redirect_url_results_<quiz_type>` (ex. redirect_url_results_poids) avant la clé globale. Toute modification est prise en compte au prochain chargement du quiz, sans redéploiement.
- Table `quiz_sessions` : RLS activé, AUCUN accès direct anonyme (ni lecture ni écriture). Toute la persistance passe par la RPC `quiz_save(p_id uuid, p_fields jsonb)` (security definer, upsert, whitelist de colonnes). Piège RLS documenté : un UPDATE anonyme avec WHERE sur id exige une policy SELECT, d'où la RPC. Colonnes : `current_step` + jsonb `answers` à chaque réponse, colonnes promues (prenom, email, sexe, age, taille_cm, poids_actuel, poids_ideal, imc_actuel, imc_objectif, poids_recommande, morphotype, duree_tentative, objectif_vie, obstacle_percu, score_emotionnel, moment_ecoute, completed_at, redirect_url, quiz_type) + tracking (fbclid, utm_*, landing_variant), trigger updated_at, index sur created_at, email, current_step.
- Trigger `trg_quiz_completed` : quand `completed_at` passe de null à renseigné, `notify_quiz_completed()` POST la ligne complète en JSON (redirect_url comprise) vers la valeur de `webhook_url` via pg_net. Vide = désactivé. Se déclenche côté serveur, insensible aux bloqueurs de pub et aux fermetures d'onglet.

## Architecture du code

- `assets/quiz.css` : habillage des quiz, univers Les galets (Lexend, fond blanc, cartes arrondies). `assets/styles.css` est l'ancien habillage, encore utilisé uniquement par `poids/resultats/`.
- `assets/galets.js` : personnages et accessoires SVG (`GALETS.perso({c, f, a})`, `pile`, `groupe`, `souffle`, `silhouette`). Un nouvel accessoire = une entrée dans `ACCESSOIRES`.
- `assets/engine.js` : moteur générique (config, session, RPC quiz_save, pixel, rendus single/multi/number/scale/email, navigation). Lit `window.QUIZ`.
- `poids/quiz.js` : définition du quiz poids (étapes, calculs, écrans custom rea1/rea2/rea3/rythme, completionFields, redirectParams)
- `poids/index.html` : coquille HTML qui charge galets.js, quiz.js puis engine.js
- `tabac/` : quiz arrêt du tabac (voir plus bas), même moteur
- `assets/suivi.js` : moteur commun des bilans d'étape des clientes (`poids/suivi/`, `tabac/suivi/`)
- **Mode aperçu** : hors de `hypnotyse.com` (aperçu Vercel, localhost), rien n'est enregistré, GTM et le pixel ne se chargent pas, et la fin du quiz affiche un écran au lieu de rediriger. `?reel=1` force l'enregistrement pour un test de bout en bout (penser à supprimer la session ET le contact créés).
- `vercel.json` : redirection `/` → `/poids`
- `poids/resultats/` (+ `assets/resultats.css`) : page de résultats et de vente hébergée ici (variante B du test A/B), lit `quiz_get(sid)`, trace chaque étape via la RPC `funnel_track` (table `funnel_events`, liste fermée d'événements), renvoie vers le paiement Systeme.io avec prenom, sid, fbclid (jamais l'email dans l'URL : Meta interdit les données perso dans les URL). Aucune promesse chiffrée de perte de poids ni de taux de réussite.
- Test A/B des résultats piloté depuis `quiz_config` : `redirect_url_results_poids_b` (URL de la variante B) et `ab_resultats_poids` (part du trafic envoyée en B, 0 à 100). La variante part dans `funnel_events` (événement `results_redirect`) et se lit aussi dans `redirect_url`. Lancé le 15/11/2026 à 50 %.
- `systeme/` : blocs Code HTML à coller par Nico dans Systeme.io (les blocs RawHtml ne sont pas éditables par le MCP). `res-poids.html` = page de résultats complète (univers Les galets, personnalisée via `quiz_get(sid)`, mesure `funnel_track` page `res_poids_v3` variante `S`). `paiement-annuel-haut.html` et `paiement-mensuel-haut.html` (identiques sauf le réglage `formule`) et `paiement-bas.html` = pages de paiement ; le haut pré-remplit email et prénom via `quiz_get(sid)` en passant par le setter natif (formulaire React : un simple `.value =` s'affiche sans être enregistré) et trace `checkout_view` / `checkout_submit` (meta `whatsapp` oui/non, jamais le numéro). `maquettes/test-res.html` et `test-paiement.html` chargent ces blocs en local pour les vérifier.
- `maquettes/` : direction visuelle validée le 15/11/2026 (style appli de méditation, univers Les galets : `univers.html`, `galets.js`, `app.css`). Quiz poids et tabac passés dans ce style le 27/12/2026 (branche `refonte-galets`, en ligne seulement après validation de Nico).
- Nouveau quiz = un dossier (tabac/, sommeil/...) avec index.html + quiz.js, le moteur est réutilisé tel quel

## Logique du quiz poids

15 questions + 3 écrans de réassurance + capture email. Ordre : sexe (Femme/Homme), âge, taille, poids, poids idéal, [R1 faisabilité : IMC + poids d'équilibre Lorentz selon sexe], durée des tentatives, projection objectif de vie (2 max), obstacle perçu, morphotype, symptômes, moments de grignotage, [R2 hormones et automatismes inconscients], 3 échelles 1-5 (sucre, stress/émotions, cercle de l'échec → somme = score_emotionnel), [R3 : 580 répondantes, vous n'êtes pas seule ; textes adaptés si Homme], temps dispo + moment d'écoute, email.

- session_id UUID généré côté client, persisté en localStorage (`hy_quiz_session_poids`, une clé par quiz_type) seulement après le premier enregistrement réussi ; retente à chaque réponse sinon
- Identifiants de clic (`fbclid`, `gclid`, `gbraid`, `wbraid`) capturés depuis l'URL, persistés en localStorage (`hy_<id>`), enregistrés en colonnes et poussés dans `quiz_complete`. Seul fbclid est repassé dans l'URL de redirection. La LP Systeme.io doit transmettre ces paramètres au lien vers le quiz, sinon rien n'est capté. `gclid` sert à l'import de conversions hors ligne Google Ads au moment du prélèvement J8 (fenêtre 90 jours).
- Pixel : PageView à l'init si pixel_id renseigné, QuizStart custom au premier clic, Lead avec eventID = session_id à la capture email (déduplication CAPI)
- GTM (conteneur GTM-TGSR3C3K posé dans `poids/index.html`) et pushes dataLayer par le moteur : `start_quiz` à l'arrivée sur la question 2, puis `q3`, `q4`... `q15` à chaque question, et `quiz_complete` à la soumission avec email, prenom et les identifiants de clic. Chaque événement porte aussi `quiz_type` et `session_id`, et ne part qu'une fois (le bouton Retour ne recrée pas de doublon).
- Le formulaire final demande prénom et email seulement. Le téléphone a été retiré (barrière trop forte sur la dernière étape) ; la colonne `telephone` reste en base, inutilisée, ainsi que sa prise en charge dans `quiz_save` et `quiz_get`.
- Après la capture email : écran de processing intégré au quiz (galet qui respire, ~3,4 s, `QUIZ.processingSteps` affichées une par une), puis redirection vers redirect_url_results avec uniquement : sid, prenom, fbclid. La page de résultats récupère les réponses via la RPC `quiz_get(p_id uuid)` (security definer, renvoie email + champs de personnalisation en jsonb, jamais le tracking) pour personnaliser la page et pousser l'email en dataLayer. La même URL est stockée en colonne `redirect_url` et part dans le webhook.
- Question schizophrénie/troubles psychiques sortie du parcours : mention légale sous le formulaire email
- Copie sans termes interdits Meta (pas de "ménopause", dire "changements hormonaux" ; pas de promesse chiffrée de perte de poids)

### Promotion poids (depuis le 30/12/2026)

- **-20 % sur le forfait annuel seulement**, code `RESOLUTIONS20` (bon 370649, rattaché à la seule offre 5199250, `/paiement-poids-annuel`) : 71,92 € par an au lieu de 89,90 €. Pas de remise sur le mensuel. Le code et la remise sont écrits dans les blocs de `/lp-poids-gen`, `/res-poids` et `/paiement-poids-annuel` (bandeau `BANDEAU OFFRE BONNES RÉSOLUTIONS`, réglage `promo_code` / `promo_remise`, constante `CODE`). Ces blocs en ligne sont plus récents que les copies de `systeme/`.
- L'ancien code `RESOLUTIONS` (-30 %, bon 369698) n'est plus affiché mais reste rattaché : trois commandes l'ont utilisé les 28 et 29/12. Le pourcentage d'un bon Systeme.io ne se modifie pas, il faut en créer un autre.
- **La remise se garde aux renouvellements (décision de Nico, 30/12/2026)** : l'abonnement ne repasse pas à 89,90 €, ce qui correspond au bon Stripe en `duration: forever`. Ne rien annoncer dans les emails sur le tarif des années suivantes. Les pages en ligne disent « 71,92 € au lieu de 89,90 € » et, au paiement, « 71,92 € par an » (corrigé le 30/12/2026).
- **Emails de campagne « bonnes résolutions »** (newsletters Systeme.io) : poids 5869726, 5869728, 5869730 ; tabac 5869727, 5869729, 5869731, en attente de nouveaux leads. Ciblage par les étiquettes 2398708 (poids) et 2398709 (tabac), à remplir avant l'envoi.

## Logique du quiz tabac

Remplace le Tally `waKQey` (page Systeme.io `bilan-tabac`). 15 questions + 3 écrans + email : sexe, âge, ancienneté, type de tabac, cigarettes par jour, [R1 chiffres de l'année], raisons (3 max), méthodes essayées, 5 questions Fagerström, [R2 automatismes], moments à risque, frein principal, [R3 bénéfices de l'arrêt], rythme, email.

- Fagerström sur 10 (6 questions, cigarettes par jour comprise), seuils HAS : 0-2 très faible, 3-4 faible, 5-6 moyenne, 7-10 forte. Non calculé pour la vapoteuse seule. Le Tally affichait à tort « / 8 ».
- Budget estimé uniquement pour les cigarettes en paquet, prix dans `quiz_config` (`prix_paquet_tabac`, 12,50 €).
- Réponses propres au tabac dans `answers`, résultats calculés dans `answers.bilan` (fagerstrom, dependance, declencheur, cigarettes_an, paquets_an, cout_an), lisibles via `quiz_get`.
- Affirmations du Tally volontairement non reprises, faute de source : « 10x plus de chances », « 70 % de chances en plus ». Ne pas annoncer de taux de réussite.
- Webhook de complétion par quiz : `webhook_url_<type>`, et `webhook_url` seulement pour le poids. Sans clé `webhook_url_tabac`, un bilan tabac n'appelle rien (il ne doit jamais entrer dans le workflow n8n du poids).
- Résultats : clé `redirect_url_results_tabac`, sinon `QUIZ.resultsUrl` (ancienne page `/resultat`, qui attend des paramètres d'URL que le quiz n'envoie plus : à remplacer avant mise en ligne).
- Suivi Meta et Google identique au poids : mêmes événements dataLayer avec `quiz_type: "tabac"`, puis StartTrial, Subscribe et CSV Google via le `sid`, dès que l'offre tabac transmet le `sid` au paiement. Un nouveau plan tarifaire doit être rattaché à `program_id = 'tabac'` dans `price_plans`.

### Tunnel tabac (offre à 97 €, en ligne depuis le 27/12/2026)

- Offre : paiement unique 97 €, accès à vie, garantie 30 jours, plan Systeme.io 3686154. Prix barré 139 €, « -30 % bonnes résolutions » (décision de Nico).
- Pages : `/lp-tabac`, `/res-tabac`, `/programme-tabac` et `/paiement-tabac` (bloc du haut). Chaque page a son propre code. `/programme-tabac` (vente directe sans quiz, refaite le 29/12/2026) reprend la page de résultats : la personne choisit paquet, à rouler ou vapoteuse et règle sa dépense (10 cigarettes par jour au départ), la visite reçoit son propre `sid` et le paiement s'ouvre avec `src=direct`. Copies dans `systeme/lp-tabac.html`, `res-tabac.html`, `programme-tabac.html`, `paiement-tabac-haut.html`.
- **La promotion ne s'arrête jamais toute seule, Nico la gère à la main** : `promo : true` dans le bloc de chacune des 4 pages. `false` enlève bandeau, étiquettes et prix barré et affiche 139 €. Changer le tarif du plan Systeme.io et les textes « 97 € » du bon de commande et du bouton en même temps.
- Fin du quiz : `redirect_url_results_tabac` dans `quiz_config`. Contact Systeme.io créé par la fonction Edge `sio-lead-tabac`. Séquence de 15 emails sur environ trois semaines : campagne 1265392, **active depuis le 27/12/2026** (entrée : tag 2390317 posé par `sio-lead-tabac` via `sio_lead_tabac_tag_ids` ; arrêt à l'achat : règle 2613431 ; pause des nouvelles entrées : remettre `1222712` seul dans cette clé ; ordre et délais dans le commentaire de chaque email). Chronologie de l'email 5 : source OMS, `emro.who.int/timeliner/quit_fr.html`. Les emails 1, 12, 13 et 15 citent l'offre à 97 € : à corriger à la main à la fin de la promo.
- Achats comptés par `ads_conversions_sync_tabac_unique` (payés à la date de vente, Stripe et PayPal).

- **Page de résultats** (`/res-tabac`, refaite le 27/12/2026) : la dépense en tabac (par mois, par an, sur cinq ans) s'affiche en très grand sur fond pêche juste après le bilan, comparée au prix du programme. Tabac à rouler, vapoteuse et mixte : curseur de budget par semaine, le quiz ne calcule pas leur dépense. La page de paiement rappelle cette dépense (cigarettes en paquet seulement). Même règle de couleur que la page d'entrée.
- **Page d'entrée** (`/lp-tabac`, refaite le 27/12/2026) : bloc à part (`systeme/lp-tabac.html`), une seule action, le bilan gratuit. **Règle de couleur : le vert plein est réservé aux boutons d'action**, bandeau promo en pêche, bouton vidéo en blanc. L'événement `cta_quiz` porte `position` (haut, bilan, programme, bas, barre), et `video_tabac` part à la lecture. La vidéo de Didier est affichée en grand sous le titre. Image de départ `assets/video-tabac.jpg`, YouTube chargé au clic. L'expression « séance décisive » a été retirée du tunnel à 97 €, de la leçon 4 et des emails : ne pas la réintroduire. Elle reste sur `/paiement-tabac-reprise` et `/paiement-tabac-mensuel`, hors tunnel.

### Suivi des clientes tabac (en service depuis le 27/12/2026)

- **Séquence cliente** : campagne Systeme.io 1265597 « CLIENT TABAC 2027 », 15 emails actifs sur 60 jours (ordre et délais dans le commentaire de chaque email). Aperçu : `systeme/apercus/emails-client-tabac.html`. Remplace la campagne 820898, qui n'est plus reliée à aucun achat (dernier envoi en mai 2025).
- **Ligne éditoriale fixée par Nico** : ne jamais tout miser sur la séance 4 (« décisive ») pour ne pas décourager ceux qui n'ont pas d'effet immédiat ; dire clairement de continuer patchs, gommes et traitements. Le patch traite la dépendance physique à la nicotine, l'hypnose celle au geste, et les méthodes se cumulent.
- **Règles** : achat 2613361 (`/paiement-tabac`), 2613362 (mensuel), 2614162 (`/paiement-tabac-reprise`) ; annulation 2613364 (`/paiement-tabac` seulement : sort de la séquence et retire l'accès au cours ; ne pas y ajouter la page reprise, qui vend un abonnement avec accès jusqu'à la fin de la période payée). Plus aucun webhook Make sur les ventes tabac.
- **Bilan d'étape** : `tabac/suivi/` (`/tabac/suivi?j=7`, `j=12` depuis la leçon « bilan », `j=21`), sans GTM ni pixel. Enregistre via la RPC `bilan_submit` (table `bilans`, `program_id = 'tabac'`). `?reel=1` hors production force l'enregistrement avec `source = 'test'`.
- **Alertes Telegram** : voir « Alertes et bilans d'étape ».
- **Make** : scénarios tabac 3178235, 2977226 et 2577215 désactivés. 2637330 « Nouvelle vente » reste actif, il sert au poids.
- `bilan_config.process_url` pointe vers une fonction `bilan-process` qui n'existe pas (chantier antérieur inachevé) : sans effet.

## Alertes et bilans d'étape (tous programmes, depuis le 30/12/2026)

- **Alertes Telegram à Nico** : fonction Edge `alertes-telegram` (cron toutes les 2 minutes, table `alertes_envoyees`), pour chaque vente, début d'essai et bilan d'étape, avec un bouton WhatsApp ouvrant un message déjà rédigé. Textes dans `messages.ts` de la fonction : un nouveau programme = une ligne dans `PROGRAMMES` et ses phrases dans `BILANS` (clés = libellés exacts de la page de bilan, à changer des deux côtés).
- Bot : `@VentesHypnotyse_bot`, secret `TELEGRAM_VENTES_BOT_TOKEN`, en service depuis le 30/12/2026. S'il échoue, repli sur le bot de l'agent Instagram (WhatsApp seulement). Si la clé du bot change, relancer l'installation : POST sur la fonction avec l'en-tête `x-alertes-token` (valeur `process_token` de `bilan_config`, à passer par `net.http_post` en SQL sans l'afficher).
- **Boutons sous chaque alerte** : « Envoyer l'email » (Resend, secret `RESEND_API_KEY`), « Ouvrir dans WhatsApp » si un numéro existe, « Modifier le message » (Nico renvoie le texte corrigé, ligne « Objet : ... » facultative). Le message est affiché avant l'envoi. Table `alertes_messages`, un email ne peut pas partir deux fois (`alertes_email_reserver`). Textes de bilan sans IA : phrases fixes choisies selon les réponses, ton « bravo » (féliciter, renforcer) ou « doute » (rassurer), 13 000 combinaisons essayées. Expéditeur, adresse de réponse et copie cachée à Nico : clés `email_from`, `email_reply_to`, `email_bcc` de `bilan_config`.
- Réglages `alertes_*` de `tracking_config` : `alertes_programmes = tous` (ou liste), `alertes_mode = off` pour couper, `alertes_depuis` = rien d'antérieur n'est envoyé.
- **Pages de bilan** : moteur commun `assets/suivi.js`, définition dans `<programme>/suivi/suivi.js` (`window.SUIVI`). Poids : `/poids/suivi?j=7`, `14`, `21`. On n'y demande pas le poids, volontairement.
- **Bascule du poids faite le 30/12/2026** : emails 6008504, 6008506, 6008508 et leçons J7, J14, J21 mènent à `/poids/suivi`. Les 23 leçons et les 16 emails clientes ne contiennent plus de lien Tally. Alerte de vente Make 2637330 coupée. Scénarios de bilan Make 2549996, 2617154 et 3178199 à couper vers le 20/01/2027 (d'anciens emails déjà reçus mènent encore à Tally).
- **Anciennes pages redirigées (30/12/2026, accord de Nico)** : `/perte-poidsv1` et `/bilan-poids` vers `diag.hypnotyse.com/poids`, `/bilan-tabac` vers `diag.hypnotyse.com/tabac` (script dans le bloc Code HTML), `/lp-arret-tabac` vers `/lp-tabac` (script dans le code d'en-tête de la page). Les paramètres d'URL sont conservés. L'offre poids à 97 € en paiement unique n'est donc plus proposée après un quiz. Site WordPress (hypnotyse.com) mis à jour le même jour : plus aucun lien Tally. Les scénarios Make 5471994 et 3194658 ne reçoivent donc plus rien de nouveau et peuvent être coupés. Le site et le blog se gèrent dans `~/Documents/HYPNOTYSE/hypnotyse-seo` (son `CLAUDE.md` contient tout).

## Consentement (RGPD)

- `gtm/consent-banner.html` : bandeau Hypnotyse + Google Consent Mode v2, à coller dans GTM en HTML personnalisé sur le déclencheur **Initialisation du consentement - Toutes les pages** (pas dans les pages en dur). Pose un cookie `hy_consent` sur `.hypnotyse.com`, donc un seul affichage pour tout le tunnel (LP, diag., app.).
- Tout est refusé par défaut, `ads_data_redaction` et `url_passthrough` activés (le gclid continue de passer par l'URL même sans cookie). **Bandeau refait le 30/12/2026 (GTM version 38)** : carte compacte dans le style Les galets, gros bouton vert « Oui, j'accepte », refus en petit lien « Continuer sans accepter ». Le refus reste lisible et en un clic : ne pas le cacher ni ajouter d'étape. Panneau « Choisir » (mesure d'audience / publicité), réouverture via `hyConsent.open()`. Aperçu : `maquettes/test-bandeau.html`. Taux d'accord publicitaire avant ce changement : environ 2 bilans sur 3.
- Le moteur lit ce cookie à chaque enregistrement et le stocke en colonne `consent_ads`. **n8n ne doit pousser la CAPI Meta et l'import de conversions hors ligne Google Ads que si `consent_ads` est true** : le passage en serveur ne contourne pas le consentement.
- L'enregistrement des réponses dans Supabase n'est pas conditionné au consentement (nécessaire au service demandé), le quiz fonctionne donc même si tout est refusé.
- Pas de CMP certifiée nécessaire : cette obligation vise les éditeurs (AdSense, Ad Manager), pas les annonceurs.

## Remontée des conversions aux régies (Meta CAPI)

Deux flux complémentaires, tous deux conditionnés à `quiz_sessions.consent_ads = true` :

- **Début d'essai** : fonction `meta-capi` (existante), événement `StartTrial`, file `subscription_events`, cron `meta-capi-flush` toutes les 15 min, réglages `capi_*` dans `tracking_config`.
- **Abonnement réellement payé** (fin d'essai, conversion hors ligne) : fonction `meta-capi-paid`, événement `Subscribe`, table `ads_conversions`, cron `meta-capi-paid-daily` à 6h UTC, réglages `paid_*` dans `tracking_config`. Mise en pause : `update tracking_config set value='off' where key='paid_capi_mode'`.

Source de vérité du paiement : le premier `payment_succeeded` de l'abonnement, c'est-à-dire le vrai prélèvement Stripe, avec sa date et son montant réels. Pas de déduction à J+7 : les délais observés vont de 7 à 18 jours et les montants varient avec les remises (89,90 € mais aussi 80,91 € ou 19,90 €). **PayPal n'est branché nulle part** : aucun événement PayPal n'est jamais arrivé dans `webhook_events`. Comme PayPal pèse autant que Stripe dans le tunnel (25 abonnements sur 90 jours, 17 avec consentement), ses conversions sont **déduites** : essai démarré depuis plus de 8 jours, ni annulation ni échec non suivi d'un succès, date de paiement = début d'essai + 7 jours, `source = 'deduit'`. Brancher le vrai webhook PayPal reste préférable et rendrait la déduction inutile.

**Ventes sans essai** (depuis le 30/12/2026) : `ads_conversions_sync_sans_essai`, appelée par `ads_conversions_sync`, compte à la date de vente les achats PayPal sans essai (mensuel 19,90 €) et les paiements uniques poids, au montant réellement payé (`order.totalPrice`). Avant cette date ils n'étaient envoyés ni à Meta ni à Google. `source = 'vente'`. L'envoi à Meta retrouve aussi le bilan par email quand le lien manque, et transmet `fbp`.

**Contrôle du 30/12/2026** : StartTrial a une qualité de correspondance de 8/10 chez Meta (email, téléphone, nom, IP à 100 %, `fbp` depuis le 27/12) et Meta attribue 4 essais à la campagne sur 30 jours. Les personnes qui refusent la publicité (`consent_ads = false`) ne sont jamais envoyées par nos fonctions serveur, même hachées. **À corriger** : la balise du pixel Meta dans GTM (HTML personnalisé) envoie quand même PageView et pose `_fbp` après un refus (constaté le 30/12/2026), il lui manque la vérification de consentement `ad_storage`. Un creux de `Subscribe` ne veut pas dire que l'envoi est arrêté : vérifier d'abord si des essais se sont terminés par un paiement.

**Le tag « Paiement échoué » n'est pas utilisé dans la logique de conversion.** Sa pose fonctionne bien (règle 2533586, déclenchée sur un vrai échec), mais Systeme.io n'ayant aucun déclencheur « paiement réussi », rien ne le retire jamais. Sur 23 abonnements ayant connu un échec, 6 ont payé ensuite et le portaient à tort. Le seul signal de fin fiable que Systeme.io nous envoie est l'annulation.

**Conséquence métier, corrigée** : le tag abonne à la séquence de relance impayés (règle 2533584, campagne 1237997, 6 emails), donc des clientes à jour continuaient de recevoir jusqu'à « Votre accès va être suspendu ». La fonction `sio-untag-paid` retire désormais le tag dès qu'un paiement aboutit après un échec, toutes les 2 heures, table `sio_tag_removals`. Elle utilise le secret `SYSTEME_IO_API_KEY` (en place, testé le 09/12/2026 : `DELETE /contacts/{id}/tags/{tagId}` répond 204 et est idempotent). Sans ce secret, la fonction ne fait rien et le dit. Appel `{"check_only":true}` pour vérifier la clé sans rien modifier.

Mesure de l'efficacité de cette séquence : sur les deux cas analysés, le paiement est intervenu 6 et 11 minutes après l'ouverture d'un email de relance, et avant la tentative automatique de Stripe, programmée plusieurs jours plus tard. Ce sont les emails 2 et 3 (angle « votre bilan », « votre programme ») qui ont converti, pas l'email 1 transactionnel.

Fonctions SQL : `ads_conversions_sync` (remplit la file depuis les paiements réels), `ads_conversions_claim` / `ads_conversions_mark` (envoi), `ads_conversions_preview` et `ads_conversions_replay_source` (vérification, le rejeu étant réservé au mode test). Aucune donnée personnelle n'est recopiée dans `ads_conversions` : email, téléphone et consentement sont relus en direct à l'envoi, donc un consentement retiré est respecté. Déduplication par `event_id = sub_<order_id>`. Meta refuse les événements de plus de 7 jours, d'où un rattrapage d'historique impossible (`skipped_too_old`).

**Événement volontairement nommé `Subscribe` et non `Purchase`** : l'« Achat » du pixel est déjà occupé par Systeme.io, qui l'envoie au démarrage de l'essai (voir plus bas). Garder deux noms distincts évite de mélanger l'entrée en essai et l'argent réellement encaissé. Pour changer de nom : `update tracking_config set value='Purchase' where key='paid_capi_event_name'`.

**Google Ads** : fonction `google-ads-csv`, CSV calculé à la volée (Google vient le lire lui-même, pas de tâche planifiée), authentification HTTP Basic via `GOOGLE_CSV_USER` et `GOOGLE_CSV_PASSWORD`. Lignes produites par `ads_google_csv_rows`, action de conversion `Abonnement payé (import)`, email et téléphone hachés en SHA-256, repli par email quand le `sid` manque. Google accepte 90 jours d'historique, contre 7 chez Meta : le fichier porte donc bien plus de conversions que ce que Meta peut recevoir.

Format arrêté avec le freelance le 12/12/2026 : **pas de ligne `Parameters:TimeZone`**, le fichier commence directement par les en-têtes, et le fuseau est porté par chaque `Conversion Time` (`2026-12-06 19:08:35+01:00`, `+02:00` en été, calculé depuis `Europe/Paris` donc l'heure d'été se gère seule). **URL à donner à Google : `.../google-ads-csv/conversions.csv`**, car Google exige une URL se terminant en `.csv` ; les sous-chemins sont routés vers la même fonction et l'authentification s'applique pareil.

**Point d'entrée tag** : fonction `sio-events`, protégée par `?k=` (`SIO_EVENTS_TOKEN`), reçoit « Tag ajouté » et ne retient que « Paiement échoué », table `sio_tag_events`. Seul signal d'échec disponible pour PayPal ; il conditionne la déduction. Ventes et annulations continuent d'arriver sur `sio-webhook`, non modifié.

**L'« Achat » que Meta reçoit vient de Systeme.io** (intégration Conversions API directe) et se déclenche **à la commande, donc au démarrage de l'essai**, pas au prélèvement : 15 achats comptés pour 16 essais démarrés entre le 12 et le 29/11, dernière réception le jour du dernier essai. Ce n'est donc pas un flux pollué, c'est simplement le mauvais moment du tunnel. D'où le choix de `Subscribe` pour la vraie conversion payée.

Le code des fonctions Edge vit dans Supabase, pas dans ce dépôt (qui reste le site statique).

## Design system Hypnotyse

Couleurs : forest #1E3A2F, green #2E7D5E, light green #7FC4A6, fond vert #E8F2EE, cream #F7F3ED, texte #1A2E24, muted #4A5E54, labels #8A9E96, red #C44A3A, orange #C8784A, gold #E8A020. Fonts : Cormorant Garamond (titres, italique pour les mots accentués), Inter (corps et chiffres). Mobile-first, max-width 720px, body 16px minimum, titres 28px+ sur mobile. Jamais de tiret cadratin dans les textes.

## Déploiement Vercel

1. `vercel deploy` depuis ce dossier (projet statique, index.html à la racine) ou glisser-déposer sur vercel.com
2. Ajouter le domaine diag.hypnotyse.com dans le projet Vercel
3. Chez l'hébergeur DNS : CNAME `diag` → `cname.vercel-dns.com`
4. Tester le parcours complet, vérifier les lignes dans quiz_sessions, puis renseigner pixel_id dans quiz_config

## Style de travail de Nico

Direct, itératif, corrections ciblées. Ton français naturel, tutoiement, phrases fluides, pas de listes à rallonge. Jamais de tirets cadratins.
