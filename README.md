# Vision board

Tableau de visualisation personnel : images, textes et objectifs, placés librement.

```sh
npm install
npm run deploy  # met à jour l'application : http://localhost:5180
npm run dev     # développement, avec des données séparées : http://localhost:5181
```

Les données restent dans IndexedDB, dans le navigateur utilisé, et sont liées à l'adresse
`localhost:5180`. Changer de navigateur ou de port affiche un tableau vide, et effacer les
données du site efface le tableau : utiliser **Exporter** régulièrement.

**Exporter** sauvegarde tous les tableaux. **Importer** les ajoute à côté des tableaux existants, sans rien remplacer.

## Stack

Application entièrement côté navigateur : ni serveur applicatif, ni compte, ni base de données distante.

| Rôle | Outil | Pourquoi |
|---|---|---|
| Interface | [React](https://react.dev) 19 et TypeScript | Composants et typage strict des éléments du tableau |
| Compilation | [Vite](https://vite.dev) 8 | Démarrage et compilation rapides |
| Style | [Tailwind CSS](https://tailwindcss.com) 4 | Styles au plus près des composants |
| Déplacer, redimensionner, pivoter | [react-moveable](https://github.com/daybrush/moveable) | Gère les trois gestes, rotation comprise |
| État et historique | [Zustand](https://zustand.docs.pmnd.rs) | Store léger ; annuler et rétablir reposent sur des instantanés |
| Stockage | IndexedDB avec [Dexie](https://dexie.org) | Enregistre les images, contrairement à `localStorage`, vite saturé |
| Export PNG | [modern-screenshot](https://github.com/qq15725/modern-screenshot) | Convertit le tableau affiché en image |
| Installation, hors connexion | [vite-plugin-pwa](https://vite-pwa-org.netlify.app) | Génère le manifeste et le service worker |
| Polices | [Fontsource](https://fontsource.org) | Polices incluses dans l'application, sans appel externe |
| Vérification du code | [Oxlint](https://oxc.rs) | Lint rapide |
| Mise en service locale | systemd et `http.server` de Python | Sert les fichiers compilés, sur cet ordinateur uniquement |

### Organisation du code

| Fichier | Contenu |
|---|---|
| `src/types.ts` | Modèle de données, fonds, polices, cadres et catégories |
| `src/store.ts` | État, actions, historique et enregistrement |
| `src/db.ts` | Schéma IndexedDB et accès aux images |
| `src/backup.ts` | Export, vérification et import des sauvegardes |
| `src/tasks.ts` | Opérations sur les tâches |
| `src/route.ts` | Adresse de la page d'un élément |
| `src/png.ts` | Export en image |
| `src/quotes.ts` | Citation du jour |
| `src/components/` | Tableau, éléments, barre d'outils et panneaux |

## Service

L'application est servie en permanence par un service systemd utilisateur, démarré à l'ouverture de session.
Première installation :

```sh
npm run deploy
cp deploy/visionboard.service ~/.config/systemd/user/
systemctl --user enable --now visionboard
```

Après une modification du code, `npm run deploy` suffit. État : `systemctl --user status visionboard`.
Pour l'arrêter définitivement : `systemctl --user disable --now visionboard`.

## Utilisation

**Plein écran** affiche le tableau sans aucun bouton, cadré sur son contenu ; `Échap` pour revenir.

**Ouvrir la page**, sur un élément sélectionné, affiche ses tâches (échéance, priorité, sous-tâches) et ses notes.
Un double-clic ouvre aussi la page d'une image. `Échap` ou Précédent pour revenir au tableau.

**Image PNG** crée une image cadrée comme en plein écran, aux proportions de l'écran.

Raccourcis : `Ctrl+Z` et `Ctrl+Maj+Z` (annuler, rétablir), flèches (déplacer, `Maj` pour aller plus vite), `Ctrl+D` (dupliquer),
`Suppr` (supprimer), `Échap` (désélectionner), `Ctrl+V` (coller une image ou un texte).
