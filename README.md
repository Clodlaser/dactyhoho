# Dactyhoho — Apprentissage de la dactylographie (auto-hébergé)

Application web auto-hébergée d'apprentissage de la dactylographie conçue pour un enfant de 9 ans, avec suivi parental anti-triche et notifications natives `ntfy`. Fonctionne **100 % en réseau local** (zéro CDN, polices et icônes embarquées).

## Fonctionnalités
- **Clavier virtuel interactif** : **QWERTZ suisse romand** par défaut (`ASDF JKLÉ`, `Y`/`Z`, `é`, `à`, `è`, `$`, touches mortes `^` et `¨`), sélecteur **AZERTY français**, code couleur par doigt, légende visuelle des deux mains et règle du `Shift` opposé.
- **Amorçage posture** : demande `F` puis `J` avant chaque exercice.
- **Curriculum progressif** : 6 modules (33 leçons en français) + mode **Entraînement ciblé (2 min)** sur les 3 touches les plus ratées des 7 derniers jours.
- **Chronomètre anti-triche** : incrémenté uniquement sur frappes valides, pause automatique après 4 s d'inactivité ou changement d'onglet, persistance SQLite toutes les 10 s et en fin d'exercice.
- **Espace Parent (`/parent`)** : protégé par code PIN (`HttpOnly`), pilotage 1-clic du curriculum (débloquer, valider, sauter, reset, définir active), gestion de la série (*streak*), Mode Vacances, jours obligatoires, heatmap 90 jours, courbes 30 jours, Top 5 erreurs et notifications `ntfy`.

## Déploiement Docker (recommandé)

```bash
cp .env.example .env
# Éditer .env (PARENT_PIN, DAILY_GOAL_MINUTES, NTFY_TOPIC, NTFY_TOKEN, etc.)
docker compose up -d --build
```

L'application est accessible sur `http://<ip-serveur>:3000/` (enfant) et `http://<ip-serveur>:3000/parent` (parent).

## Développement local

```bash
npm install
npm run build
npm test
npm start
```
