// Liste unique des points du rituel de départ.
// Utilisée par la checklist complète, le mode guidé et le mode assistant :
// modifier un point ici le met à jour partout.
// Format : [pièce, icône, [actions...]]
const CHECKLIST_GROUPS = [
  ['Salles de bains','🛁',['Récupérer le linge humide','Vider les poubelles des SdB']],
  ['Chambres','🛏️',['Tirer les lits du mur','Retirer les draps des lits','Fermer les Velux (incluant celui de la salle de bains)']],
  ['Salon','🛋️',['Enlever les cendres de la cheminée','Couvrir les 3 canapés']],
  ['Extérieur','🌿',["Ranger la plancha (dans l'atelier)","Ne rien laisser dehors sous l'appentis","Fermer l'atelier"]],
  ['Cuisine','🍽️',['Vider cafetière Nespresso','Vider le frigo','Faire une photo du frigo','Laisser le lave-vaisselle ouvert',"Couvrir l'électroménager avec leur housse",'Ne pas laisser de pain et de nourriture dans la cuisine ! (souris)','Sortir les poubelles','Couper le chauffe-eau au compteur (baisser le bouton « chauffe-eau »)']],
  ['Check final','🔐',['Vérifier les radiateurs (mode auto/maison)','Fermer les volets (avec les barres)','Fermer aussi le volet des WC !','Mettre les protections sur les portes','Fermer la porte du séjour à clefs',"Fermer la porte d'entrée à clefs",'Régler le programme de chauffage']]
];

// Nombre total de points (affiché sur les pages).
const CHECKLIST_COUNT = CHECKLIST_GROUPS.reduce((n, [, , items]) => n + items.length, 0);

// Les réponses sont enregistrées par position dans la liste. À chaque ajout,
// retrait ou déplacement d'un point, incrémenter cette version : les réponses
// en cours sont alors remises à zéro au lieu de se décaler d'une ligne.
const CHECKLIST_STORAGE_VERSION = 'v3';
