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

**Image PNG** crée une image cadrée comme en plein écran, aux proportions de l'écran.

Raccourcis : `Ctrl+Z` et `Ctrl+Maj+Z` (annuler, rétablir), flèches (déplacer, `Maj` pour aller plus vite), `Ctrl+D` (dupliquer),
`Suppr` (supprimer), `Échap` (désélectionner), `Ctrl+V` (coller une image ou un texte).
