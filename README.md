# Atlas Vexillaire

Répertoire personnel des drapeaux du monde : origine, symbolique et drapeaux alternatifs pour chaque pays.

## Structure du projet

```
.
├── index.html                 → Le site (interface, carte, grille, panneau de détail)
├── data/
│   ├── countries/              → Source de vérité : un fichier JSON par pays (np.json, ca.json...)
│   └── countries.json          → Fichier assemblé, généré automatiquement — NE PAS ÉDITER À LA MAIN
└── tools/
    ├── build.js                → Script de validation + assemblage
    └── add-country.html        → Formulaire local pour générer une nouvelle fiche pays
```

## Flux de travail pour ajouter ou modifier un pays

1. **Générer la fiche** : ouvre `tools/add-country.html` dans ton navigateur (double-clic suffit, pas besoin de serveur), remplis le formulaire, clique sur « Générer le JSON », copie le résultat.
   *(Ou : édite/crée directement un fichier dans `data/countries/` si tu préfères écrire le JSON à la main.)*

2. **Enregistrer** : colle le JSON dans un fichier `data/countries/[code].json` (ex: `data/countries/fr.json` pour la France). Le nom du fichier doit correspondre au champ `"code"`.

3. **Valider et assembler** : depuis la racine du projet, lance :
   ```
   node tools/build.js
   ```
   Le script vérifie que chaque fiche a tous les champs requis, une syntaxe correcte, un code à 2 lettres, des coordonnées plausibles, etc. S'il trouve une erreur, il te dit exactement quel fichier et quel champ corriger, et **ne met pas à jour** `data/countries.json` tant que ce n'est pas corrigé.

4. **Publier** :
   ```
   git add .
   git commit -m "Ajout de la fiche France"
   git push
   ```
   GitHub Pages republie automatiquement le site en quelques secondes.

## Voir le site en local

Le site charge `data/countries.json` via `fetch`, ce qui ne fonctionne pas si tu ouvres `index.html` en double-clic (restriction de sécurité des navigateurs sur les fichiers locaux `file://`). Il faut un petit serveur local :

```
python3 -m http.server 8000
```
puis ouvre `http://localhost:8000` dans ton navigateur.

(Si tu n'as pas Python : `npx serve` fonctionne aussi si tu as Node.js installé.)

## Schéma d'une fiche pays

```jsonc
{
  "code": "fr",              // 2 lettres, code ISO 3166-1 alpha-2 (utilisé pour l'image du drapeau via flagcdn.com)
  "name": "France",
  "continent": "Europe",      // Afrique / Amériques / Asie / Europe / Océanie
  "lat": 46.2276,
  "lng": 2.2137,
  "adopted": "...",           // Date ou période d'adoption, en texte libre
  "colors": [
    { "label": "Bleu", "meaning": "..." }
  ],
  "symbols": [
    { "label": "...", "meaning": "..." }
  ],
  "origin": "Texte expliquant l'histoire du drapeau.",
  "alts": [
    { "name": "...", "era": "...", "desc": "..." }
  ]
}
```

## Prochaines étapes possibles

- Étendre à l'ensemble des ~195 pays
- Mettre en place GitHub Pages (Settings → Pages → déployer depuis la branche principale)
- Plus tard, si besoin d'interactions visiteurs (suggestions, corrections) : ajouter un vrai backend (ex: Supabase) sans toucher à la structure actuelle
