/* IFI V3 — interactions non essentielles (le site reste complet sans JavaScript).
   Statut : brouillon / Date : 2026-11-28 / Source : cahier v4.2 §8 bis (encart à 60 % de lecture), §9 bis (mouvement lent, réduit si demandé), §13 (YouTube au clic). */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("ifi-js");
  var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function memoire(cle, valeur) {
    try {
      if (valeur === undefined) return window.sessionStorage.getItem(cle);
      window.sessionStorage.setItem(cle, valeur);
    } catch (e) { return null; }
  }

  /* Un seul moment animé : la filière RS → BC03 → titre se trace quand elle entre à l'écran (P1 10 b, 02/12/2026).
     Sans JavaScript ou avec mouvement réduit, elle est affichée d'emblée. */
  var filieres = document.querySelectorAll(".ifi-filiere");
  if (!reduit && "IntersectionObserver" in window) {
    filieres.forEach(function (f) { f.classList.add("est-a-tracer"); });
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("est-tracee"); obs.unobserve(en.target); } });
    }, { threshold: 0.45 });
    filieres.forEach(function (f) { obs.observe(f); });
  }

  /* Page Équipe (04/12/2026) : les cartes apparaissent en fondu, l'une après l'autre, à l'entrée dans l'écran.
     Sans JavaScript ou avec mouvement réduit, elles sont affichées d'emblée. */
  var aReveler = document.querySelectorAll(".ifi-membre, .ifi-vedette, .ifi-equipe-groupe__tete, .ifi-reveler"); /* + pages secteur (04/12/2026) */
  if (aReveler.length && !reduit && "IntersectionObserver" in window) {
    aReveler.forEach(function (el) {
      var freres = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
      el.style.setProperty("--delai", (Math.max(freres, 0) * 90) + "ms");
      el.classList.add("est-a-reveler");
    });
    var obsR = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("est-revele"); obsR.unobserve(en.target); } });
    }, { threshold: 0.2, rootMargin: "0px 0px -40px 0px" });
    aReveler.forEach(function (el) { obsR.observe(el); });
  }

  /* Toutes les pages (panel ergonomie du 05/12/2026, P0 n° 1) : la barre mobile n'apparaît qu'une fois
     le haut de page (formulaire de l'accueil ou boutons du bandeau) sorti de l'écran, pour ne pas doubler le bouton principal.
     Sans JavaScript, elle reste affichée. */
  var barre = document.querySelector(".ifi-barre-mobile");
  var haut = document.querySelector("#contenu section"); /* premier bloc de la page (le formulaire du bas porte aussi .ifi-hero__carte) */
  var bandeau = haut && (haut.querySelector(".ifi-hero__carte") || haut.querySelector(".ifi-actions") || haut);
  if (barre && bandeau && "IntersectionObserver" in window) {
    barre.classList.add("est-masquee");
    new IntersectionObserver(function (entrees) {
      var en = entrees[0];
      barre.classList.toggle("est-masquee", en.isIntersecting || en.boundingClientRect.top > 0);
    }).observe(bandeau);
  }

  /* Un seul sous-menu ouvert à la fois ; fermeture au clic extérieur et à Échap */
  var deroulants = document.querySelectorAll(".ifi-deroulant");
  deroulants.forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (d.open) deroulants.forEach(function (autre) { if (autre !== d) autre.open = false; });
    });
  });
  document.addEventListener("click", function (ev) {
    deroulants.forEach(function (d) { if (d.open && !d.contains(ev.target)) d.open = false; });
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") deroulants.forEach(function (d) { if (d.open) { d.open = false; d.querySelector("summary").focus(); } });
  });

  /* Encart ressource : après environ 60 % de lecture, refermable, ne revient pas pendant la visite */
  var encart = document.querySelector("[data-encart]");
  if (encart && memoire("ifi-encart-ferme") !== "1") {
    var montre = false;
    var surDefilement = function () {
      var h = doc.scrollHeight - window.innerHeight;
      if (!montre && h > 0 && window.scrollY / h > 0.6) {
        montre = true;
        encart.hidden = false;
        window.removeEventListener("scroll", surDefilement);
      }
    };
    window.addEventListener("scroll", surDefilement, { passive: true });
    var fermer = encart.querySelector("[data-encart-fermer]");
    if (fermer) fermer.addEventListener("click", function () { encart.hidden = true; memoire("ifi-encart-ferme", "1"); });
  }

  /* Vidéos YouTube : lecteur youtube-nocookie chargé seulement au clic */
  document.querySelectorAll(".ifi-video a[data-youtube]").forEach(function (a) {
    var id = a.getAttribute("data-youtube");
    if (!id) return;
    a.addEventListener("click", function (ev) {
      ev.preventDefault();
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0";
      f.title = a.textContent.replace("▶", "").trim();
      f.allow = "autoplay; encrypted-media; picture-in-picture";
      f.allowFullscreen = true;
      f.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0";
      a.parentNode.appendChild(f);
      a.remove();
    });
  });

  /* Catalogue : filtres par domaine (la liste complète reste visible sans JavaScript) */
  var filtres = document.querySelector("[data-filtres]");
  var catalogue = document.querySelector("[data-catalogue]");
  if (filtres && catalogue) {
    filtres.hidden = false;
    /* « Autres formations » : visibles seulement avec leur propre filtre, pas dans « Toutes » */
    catalogue.querySelectorAll("[data-hors-tout]").forEach(function (c) { c.hidden = true; });
    filtres.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-filtre]");
      if (!b) return;
      var f = b.getAttribute("data-filtre");
      filtres.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      catalogue.querySelectorAll("[data-domaine]").forEach(function (c) { c.hidden = f === "tout" ? c.hasAttribute("data-hors-tout") : c.getAttribute("data-domaine") !== f; });
    });
  }

  /* Formulaires de l'aperçu : aucun envoi (l'extension WordPress les remplace) */
  document.querySelectorAll("form[data-apercu]").forEach(function (f) {
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var p = f.querySelector(".ifi-rgpd");
      if (p && !f.querySelector("[data-apercu-msg]")) {
        var m = document.createElement("p");
        m.setAttribute("data-apercu-msg", "");
        m.setAttribute("role", "status");
        m.className = "ifi-note";
        m.textContent = "Aperçu : ce formulaire sera branché à Bitrix par l'extension de formulaires de WordPress.";
        f.insertBefore(m, p);
      }
    });
  });

  /* Accueil : bande de photos qui défile (03/12/2026) : CSS seul (pause au survol, à l'arrêt si mouvement réduit). Bouton pause retiré à la demande de Nicolas. */

  /* Accueil : prise de rendez-vous en plusieurs étapes (03/12/2026, inspiré du parcours Alegria).
     Aperçu : les créneaux sont fictifs et rien n'est envoyé. En production, l'outil de rendez-vous et l'extension de formulaires
     (spécification : specs_fonctionnelles/FORMULAIRE_ECHANGE_RAPIDE.md) remplacent ce bloc. Les données ne passent jamais dans l'adresse. */
  var rdv = document.querySelector("[data-rdv]");
  var rdvCfgEl = rdv && rdv.querySelector("[data-rdv-config]");
  if (rdv && rdvCfgEl) {
    var cfg = JSON.parse(rdvCfgEl.textContent);
    var etat = { prenom: "", email: "", parcours: null, jour: null, heure: null, nom: "", tel: "", entreprise: "", reponses: {}, q: 0, debutJours: 0 };
    var etapes = {};
    rdv.querySelectorAll("[data-rdv-etape]").forEach(function (el) { etapes[el.getAttribute("data-rdv-etape")] = el; });
    var zone = etapes.parcours;
    var JOURS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
    var JOURS_LONGS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
    var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
    var ICONE_CAL = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
    var ICONE_OK = '<svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

    function echap(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
    function accent(t) { return echap(t).replace(/\*(.+?)\*/g, '<span class="ifi-accent-texte">$1</span>'); }
    /* Erreurs accessibles (audit accessibilité du 07/12/2026, WCAG 3.3.1, 3.3.3, 4.1.3) : un message par champ, relié au champ
       par aria-describedby, annoncé par une zone role="alert" ; le focus va sur le premier champ à corriger. */
    var MESSAGES = { prenom: "Indiquez votre prénom.", email: "Indiquez votre adresse e-mail.", nom: "Indiquez votre nom.",
      entreprise: "Indiquez le nom de votre entreprise.", tel: "Indiquez votre numéro de téléphone." };
    function erreurChamp(i) {
      var v = i.value.trim(), n = i.name;
      if (!v) return MESSAGES[n] || "Ce champ est à remplir.";
      if (i.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Vérifiez votre adresse e-mail, par exemple prenom@entreprise.fr.";
      if (i.type === "tel" && v.replace(/\D/g, "").length < 9) return "Vérifiez votre numéro : au moins 9 chiffres, avec l’indicatif hors de France.";
      return "";
    }
    function verifier(f) {
      var premier = null, nb = 0;
      f.querySelectorAll("input[required]").forEach(function (i) {
        var msg = erreurChamp(i), id = i.id + "-erreur", p = document.getElementById(id);
        var desc = (i.getAttribute("aria-describedby") || "").split(" ").filter(function (x) { return x && x !== id; });
        if (msg) {
          if (!p) { p = document.createElement("p"); p.className = "ifi-erreur"; p.id = id; i.closest(".ifi-champ").appendChild(p); }
          p.textContent = msg; desc.push(id); i.setAttribute("aria-invalid", "true"); nb++; if (!premier) premier = i;
        } else { if (p) p.remove(); i.setAttribute("aria-invalid", "false"); }
        if (desc.length) i.setAttribute("aria-describedby", desc.join(" ")); else i.removeAttribute("aria-describedby");
      });
      var res = f.querySelector("[data-rdv-erreur]");
      if (res) { res.setAttribute("role", "alert"); res.textContent = nb ? (nb > 1 ? nb + " champs sont à corriger." : "Un champ est à corriger.") : ""; res.hidden = !nb; }
      if (premier) premier.focus();
      return !premier;
    }
    function montrer(nom) {
      Object.keys(etapes).forEach(function (k) { etapes[k].hidden = k !== nom; });
      var titre = etapes[nom].querySelector("h2, h3");
      if (titre && nom !== "identite") { titre.setAttribute("tabindex", "-1"); titre.focus({ preventScroll: true }); }
      var haut = rdv.getBoundingClientRect().top;
      if (haut < 80) window.scrollBy({ top: haut - 90, behavior: reduit ? "auto" : "smooth" });
    }
    function jours() { // 10 prochains jours ouvrés (aperçu)
      var liste = [], d = new Date(); d.setHours(0, 0, 0, 0);
      while (liste.length < 10) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) liste.push(new Date(d)); }
      return liste;
    }
    function heures() {
      var l = [];
      for (var m = 9 * 60; m <= 11 * 60 + 40; m += 20) l.push(m);
      for (m = 14 * 60; m <= 17 * 60 + 20; m += 20) l.push(m);
      return l.map(function (x) { return ("0" + Math.floor(x / 60)).slice(-2) + ":" + ("0" + x % 60).slice(-2); });
    }
    function libelleJour(d, court) { return court ? JOURS_LONGS[d.getDay()] + " " + d.getDate() + " " + MOIS[d.getMonth()].slice(0, 4).replace(/\.?$/, ".") : JOURS_LONGS[d.getDay()] + " " + d.getDate() + " " + MOIS[d.getMonth()]; }
    function rappel() {
      return '<p class="ifi-rdv__rappel">' + ICONE_CAL + '<span><strong>' + echap(libelleJour(etat.jour, true) + " à " + etat.heure) + "</strong> · " + cfg.duree +
        ' min</span><button type="button" class="ifi-rdv__lien" data-rdv-action="creneau">Modifier</button></p>';
    }
    function entete(pourcent) {
      var p = cfg.parcours[etat.parcours];
      return '<div class="ifi-rdv__progression"><img src="/assets/' + p.logo + '.svg" alt="' + (etat.parcours === "particulier" ? "IFI School" : "IFI Solutions") +
        '" width="94" height="20"><span class="ifi-rdv__barre" role="progressbar" aria-label="Progression" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pourcent +
        '"><span style="width:' + pourcent + '%"></span></span></div>';
    }
    function rendre(html) { zone.innerHTML = html; zone.className = "ifi-rdv__etape ifi-rdv--" + etat.parcours; montrer("parcours"); }

    function etapeCreneau() {
      var p = cfg.parcours[etat.parcours], js = jours(), vus = js.slice(etat.debutJours, etat.debutJours + 5);
      if (!etat.jour) etat.jour = js[0];
      var puces = vus.map(function (d) {
        var actif = d.getTime() === etat.jour.getTime();
        return '<button type="button" class="ifi-rdv__jour" aria-pressed="' + actif + '" data-rdv-jour="' + d.getTime() + '"><span>' + JOURS[d.getDay()] +
          '</span><strong>' + d.getDate() + "</strong></button>";
      }).join("");
      var creneaux = heures().map(function (h) {
        return '<li><button type="button" class="ifi-rdv__heure" aria-pressed="' + (etat.heure === h) + '" data-rdv-heure="' + h + '">' + h + "</button></li>";
      }).join("");
      var mois = MOIS[vus[0].getMonth()]; mois = mois.charAt(0).toUpperCase() + mois.slice(1) + " " + vus[0].getFullYear();
      rendre(entete(25) + '<h3 tabindex="-1">' + accent(p.creneau_titre) + "</h3><p class=\"ifi-rdv__texte\">" + echap(p.creneau_texte) +
        '</p><button type="button" class="ifi-rdv__lien ifi-rdv__lien--accent" data-rdv-action="choix">Ce n’est pas votre demande ?</button>' +
        '<div class="ifi-rdv__mois"><button type="button" class="ifi-rdv__fleche" data-rdv-action="avant" aria-label="Jours précédents"' + (etat.debutJours ? "" : " disabled") +
        '>←</button><strong>' + mois + '</strong><button type="button" class="ifi-rdv__fleche" data-rdv-action="apres" aria-label="Jours suivants"' +
        (etat.debutJours + 5 < js.length ? "" : " disabled") + '>→</button></div><div class="ifi-rdv__jours">' + puces + '</div><ul class="ifi-rdv__heures" aria-label="Horaires disponibles">' + creneaux + "</ul>" +
        (etat.heure ? '<div class="ifi-rdv__choisi"><p><strong>' + echap(libelleJour(etat.jour)) + "</strong> <span>" + etat.heure +
          '</span></p><button type="button" class="ifi-btn ifi-btn--principal ifi-rdv__suivant" data-rdv-action="infos">Confirmer ce créneau <span aria-hidden="true">→</span></button></div>' : ""));
      var sel = zone.querySelector('.ifi-rdv__heure[aria-pressed="true"]');
      if (sel) sel.scrollIntoView({ block: "nearest" });
    }
    function etapeInfos() {
      var p = cfg.parcours[etat.parcours];
      rendre(entete(45) + '<h3 tabindex="-1">Encore <span class="ifi-accent-texte">quelques infos</span></h3>' + rappel() +
        '<form class="ifi-formulaire ifi-rdv__form" data-rdv-form="infos" novalidate>' +
        '<div class="ifi-champ"><label for="rdv-nom">Nom</label><input id="rdv-nom" name="nom" autocomplete="family-name" required value="' + echap(etat.nom) + '" placeholder="Votre nom"></div>' +
        (p.entreprise ? '<div class="ifi-champ"><label for="rdv-entreprise">Entreprise</label><input id="rdv-entreprise" name="entreprise" autocomplete="organization" required value="' + echap(etat.entreprise) + '" placeholder="Nom de votre entreprise"></div>' : "") +
        '<div class="ifi-champ"><label for="rdv-tel">Téléphone</label><div class="ifi-rdv__tel"><input id="rdv-tel" name="tel" type="tel" autocomplete="tel" required aria-describedby="rdv-tel-aide" value="' + echap(etat.tel) + '" placeholder="06 12 34 56 78"></div><p class="ifi-aide" id="rdv-tel-aide">Hors de France : indiquez l’indicatif (par exemple +41, +262).</p></div>' +
        '<p class="ifi-erreur ifi-erreur--resume" data-rdv-erreur hidden></p>' +
        '<button class="ifi-btn ifi-btn--principal ifi-rdv__suivant" type="submit">Continuer <span aria-hidden="true">→</span></button></form>');
    }
    function etapeQuestion() {
      var p = cfg.parcours[etat.parcours], q = p.questions[etat.q], n = p.questions.length;
      var pct = 55 + Math.round(40 * etat.q / n), corps;
      var val = etat.reponses[q.id];
      if (q.zone) {
        corps = '<form class="ifi-formulaire ifi-rdv__form" data-rdv-form="question"><div class="ifi-champ"><label class="ifi-visuellement-cache" for="rdv-' + q.id + '">' + echap(q.titre) +
          '</label><textarea id="rdv-' + q.id + '" name="' + q.id + '" rows="4" placeholder="Quelques mots suffisent">' + echap(val || "") + "</textarea></div>" +
          '<button class="ifi-btn ifi-btn--principal ifi-rdv__suivant" type="submit">Continuer <span aria-hidden="true">→</span></button></form>';
      } else if (q.multiple) {
        corps = '<form class="ifi-rdv__form" data-rdv-form="question"><fieldset class="ifi-rdv__options"><legend class="ifi-visuellement-cache">' + echap(q.titre) + "</legend>" +
          q.options.map(function (o, i) {
            var c = (val || []).indexOf(o) > -1;
            return '<label class="ifi-rdv__option"><input type="checkbox" name="' + q.id + '" value="' + echap(o) + '"' + (c ? " checked" : "") + "><span>" + echap(o) + "</span></label>";
          }).join("") + '</fieldset><p class="ifi-rdv__aide">Plusieurs choix possibles</p><p class="ifi-erreur" data-rdv-erreur hidden>Choisissez au moins une réponse.</p>' +
          '<button class="ifi-btn ifi-btn--principal ifi-rdv__suivant" type="submit">Continuer <span aria-hidden="true">→</span></button></form>';
      } else {
        corps = '<ul class="ifi-rdv__options" role="list">' + q.options.map(function (o, i) {
          return '<li><button type="button" class="ifi-rdv__option" aria-pressed="' + (val === o) + '" data-rdv-reponse="' + echap(o) + '"><span class="ifi-rdv__lettre" aria-hidden="true">' +
            String.fromCharCode(65 + i) + "</span><span>" + echap(o) + "</span></button></li>";
        }).join("") + "</ul>";
      }
      rendre(entete(pct) + '<h3 tabindex="-1">' + echap(q.titre) + "</h3>" + (q.aide ? '<p class="ifi-rdv__texte">' + echap(q.aide) + "</p>" : "") + rappel() + corps +
        (q.facultatif ? '<button type="button" class="ifi-rdv__lien ifi-rdv__passer" data-rdv-action="passer">Passer cette question</button>' : "") +
        (etat.q > 0 ? '<button type="button" class="ifi-rdv__lien ifi-rdv__retour" data-rdv-action="precedent">← Question précédente</button>' : ""));
    }
    function dateIcs(d, h, plus) {
      var x = new Date(d.getTime()); x.setHours(+h.slice(0, 2), +h.slice(3) + (plus || 0), 0, 0);
      return x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    }
    function etapeConfirmation() {
      var p = cfg.parcours[etat.parcours];
      var titre = "Échange avec " + p.expert, debut = dateIcs(etat.jour, etat.heure), fin = dateIcs(etat.jour, etat.heure, cfg.duree);
      var details = "Échange de " + cfg.duree + " minutes en visio. Le lien de connexion figure dans l’e-mail de confirmation.";
      var google = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(titre) + "&dates=" + debut + "/" + fin + "&details=" + encodeURIComponent(details);
      var debIso = new Date(etat.jour.getTime()); debIso.setHours(+etat.heure.slice(0, 2), +etat.heure.slice(3), 0, 0);
      var finIso = new Date(debIso.getTime() + cfg.duree * 60000);
      var outlook = "https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&subject=" + encodeURIComponent(titre) +
        "&startdt=" + encodeURIComponent(debIso.toISOString()) + "&enddt=" + encodeURIComponent(finIso.toISOString()) + "&body=" + encodeURIComponent(details);
      var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//IFI//Echange//FR", "BEGIN:VEVENT", "UID:" + debut + "@ifi-formation.fr", "DTSTAMP:" + dateIcs(new Date(), "00:00"),
        "DTSTART:" + debut, "DTEND:" + fin, "SUMMARY:" + titre, "DESCRIPTION:" + details, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
      var apple = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
      rendre('<div class="ifi-rdv__ok">' + ICONE_OK + '</div><h3 tabindex="-1" class="ifi-rdv__centre">C’est <span class="ifi-accent-texte">confirmé</span>, ' + echap(etat.prenom) + "</h3>" +
        '<p class="ifi-rdv__texte ifi-rdv__centre">Votre invitation arrive par e-mail, avec le lien de la visio.</p>' +
        '<dl class="ifi-rdv__recap"><div><dt>Quand</dt><dd>' + echap(libelleJour(etat.jour)) + " · " + etat.heure + "</dd></div><div><dt>Format</dt><dd>Visio, " + cfg.duree + " minutes</dd></div></dl>" +
        '<p class="ifi-rdv__sous-titre">Ajouter à votre agenda</p><div class="ifi-rdv__agendas"><a class="ifi-btn ifi-btn--secondaire" href="' + google + '" target="_blank" rel="noopener">Google</a>' +
        '<a class="ifi-btn ifi-btn--secondaire" href="' + outlook + '" target="_blank" rel="noopener">Outlook</a><a class="ifi-btn ifi-btn--secondaire" href="' + apple + '" download="echange-ifi.ics">Apple</a></div>' +
        '<div class="ifi-rdv__attendre"><p class="ifi-rdv__sous-titre">Ce qui vous attend</p><ul>' + cfg.confirmation.map(function (c) { return "<li>" + echap(c) + "</li>"; }).join("") + "</ul></div>");
    }
    function suite() {
      var n = cfg.parcours[etat.parcours].questions.length;
      if (etat.q < n - 1) { etat.q++; etapeQuestion(); } else { etapeConfirmation(); }
    }

    // Étape 1 : prénom + e-mail
    var f1 = etapes.identite.querySelector("form");
    // Provenance (05/12/2026) : page_origine et page_titre sont écrits dans le HTML ; page_precedente = page interne d'où vient le visiteur
    // (chemin seulement, jamais de paramètres). Les trois champs cachés partent vers Bitrix avec le contact.
    var precedente = f1.querySelector("[data-rdv-precedente]");
    try {
      var ref = document.referrer ? new URL(document.referrer) : null;
      if (precedente && ref && ref.origin === location.origin && ref.pathname !== location.pathname) precedente.value = ref.pathname;
    } catch (err) { /* référent illisible : champ laissé vide */ }
    etat.provenance = {};
    f1.querySelectorAll('input[type="hidden"]').forEach(function (c) { etat.provenance[c.name] = c.value; });
    f1.noValidate = true;
    if (!f1.querySelector("[data-rdv-erreur]")) { var r1 = document.createElement("p"); r1.className = "ifi-erreur ifi-erreur--resume"; r1.setAttribute("data-rdv-erreur", ""); r1.hidden = true; f1.querySelector("button[type=submit], .ifi-btn").before(r1); }
    f1.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!verifier(f1)) return;
      etat.prenom = f1.querySelector('[name="prenom"]').value.trim();
      etat.email = f1.querySelector('[name="email"]').value.trim();
      rdv.querySelector("[data-rdv-qui]").textContent = etat.prenom + " · " + etat.email;
      montrer("choix");
    });
    rdv.querySelector("[data-rdv-modifier]").addEventListener("click", function () { montrer("identite"); f1.querySelector("input").focus(); });
    rdv.querySelectorAll("[data-rdv-parcours]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (etat.parcours !== b.getAttribute("data-rdv-parcours")) { etat.reponses = {}; etat.q = 0; }
        etat.parcours = b.getAttribute("data-rdv-parcours"); etapeCreneau();
      });
    });
    zone.addEventListener("click", function (ev) {
      var t = ev.target.closest("button, a"); if (!t || !zone.contains(t)) return;
      var a = t.getAttribute("data-rdv-action");
      if (t.hasAttribute("data-rdv-jour")) { etat.jour = new Date(+t.getAttribute("data-rdv-jour")); etat.heure = null; etapeCreneau(); zone.querySelector("[data-rdv-jour][aria-pressed=true]").focus(); }
      else if (t.hasAttribute("data-rdv-heure")) { etat.heure = t.getAttribute("data-rdv-heure"); etapeCreneau(); zone.querySelector("[data-rdv-action=infos]").focus(); }
      else if (t.hasAttribute("data-rdv-reponse")) { etat.reponses[cfg.parcours[etat.parcours].questions[etat.q].id] = t.getAttribute("data-rdv-reponse"); suite(); }
      else if (a === "choix") montrer("choix");
      else if (a === "avant") { etat.debutJours = Math.max(0, etat.debutJours - 5); etapeCreneau(); }
      else if (a === "apres") { etat.debutJours += 5; etapeCreneau(); }
      else if (a === "infos") etapeInfos();
      else if (a === "creneau") etapeCreneau();
      else if (a === "passer") suite();
      else if (a === "precedent") { etat.q--; etapeQuestion(); }
    });
    zone.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var f = ev.target, err = f.querySelector("[data-rdv-erreur]");
      if (f.getAttribute("data-rdv-form") === "infos") {
        if (!verifier(f)) return;
        etat.nom = f.nom.value.trim(); etat.tel = f.tel.value.trim(); if (f.entreprise) etat.entreprise = f.entreprise.value.trim();
        etat.q = 0; etapeQuestion(); return;
      }
      var q = cfg.parcours[etat.parcours].questions[etat.q];
      if (q.multiple) {
        var coches = Array.prototype.map.call(f.querySelectorAll("input:checked"), function (i) { return i.value; });
        if (!coches.length) { err.setAttribute("role", "alert"); err.hidden = false; f.querySelector("input[type=checkbox]").focus(); return; }
        etat.reponses[q.id] = coches;
      } else if (q.zone) { etat.reponses[q.id] = f.querySelector("textarea").value.trim(); }
      suite();
    });
  }

})();
