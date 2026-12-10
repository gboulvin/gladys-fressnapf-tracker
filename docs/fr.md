# Fressnapf Tracker

Traceurs GPS Fressnapf pour animaux : position et batterie. L'intégration lit vos traceurs dans le cloud Fressnapf (accès internet requis) et les publie comme appareils Gladys.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Fressnapf Tracker** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ajoutez d'abord vos traceurs dans l'application Fressnapf, avec votre compte Fressnapf Tracker. Puis, dans l'onglet **Configuration** :

1. Saisissez le numéro de téléphone de votre compte Fressnapf (format international, ex. `+33612345678`) et cliquez sur **Demander un code SMS**.
2. Saisissez le code reçu par SMS et cliquez sur **Vérifier le code SMS**.
3. Réglez éventuellement l'**intervalle de rafraîchissement** (60 à 3600 secondes, 300 par défaut).

La connexion est conservée dans le conteneur de l'intégration (`/data`) : inutile de se reconnecter après un redémarrage.

## Utilisation

Ouvrez l'onglet **Découverte** : chaque traceur apparaît comme un appareil à ajouter. Ses fonctionnalités :

- **Batterie** (%) et **En charge** ;
- **Position** : latitude et longitude sous forme de texte (`48.85, 2.35`) ;
- **Lampe** et **Mode veille** (seulement pour les traceurs qui les gèrent) : des interrupteurs commandables. La lampe ne fonctionne que si le traceur a été vu récemment.

Le cloud est lu à l'intervalle choisi ; un traceur n'est jamais lu plus d'une fois toutes les 10 secondes.

## Scènes et tableaux de bord

**Déclencheurs**

- **Batterie du traceur faible** : la batterie est tombée à 20 % ou moins (une fois par baisse). Variables : nom du traceur, batterie.
- **Charge du traceur modifiée** : le traceur a été posé sur son chargeur ou retiré. Filtre sur le nouvel état ; variables : nom du traceur, batterie, état.

**Actions**

- **Rafraîchir les traceurs** : lit tous les traceurs maintenant. Sortie : nombre de traceurs rafraîchis.
- **Lampe du traceur** : allume ou éteint la lampe d'un traceur.
- **Mode veille du traceur** : active ou désactive le mode veille pour économiser la batterie.

**Widget**

- **Traceurs d'animaux** : tuiles de batterie (en direct), état de charge et « vu récemment » de chaque traceur, et un bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-fressnapf-tracker/issues).
