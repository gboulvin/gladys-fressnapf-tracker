# Fressnapf Tracker

Fressnapf GPS-Tracker für Haustiere: Standort und Akku. Die Integration liest Ihre Tracker aus der Fressnapf-Cloud (Internetzugang erforderlich) und stellt sie als Gladys-Geräte bereit.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Fressnapf Tracker** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Fügen Sie Ihre Tracker zuerst in der Fressnapf-App mit Ihrem Fressnapf-Tracker-Konto hinzu. Dann im Tab **Konfiguration**:

1. Geben Sie die Telefonnummer Ihres Fressnapf-Kontos ein (internationales Format, z. B. `+4915112345678`) und klicken Sie auf **SMS-Code anfordern**.
2. Geben Sie den per SMS erhaltenen Code ein und klicken Sie auf **SMS-Code bestätigen**.
3. Stellen Sie optional das **Aktualisierungsintervall** ein (60 bis 3600 Sekunden, Standard 300).

Die Anmeldung wird im Container der Integration (`/data`) gespeichert: Nach einem Neustart ist keine erneute Anmeldung nötig.

## Verwendung

Öffnen Sie den Tab **Erkennung**: Jeder Tracker erscheint als Gerät, das Sie hinzufügen können. Funktionen:

- **Akku** (%) und **Lädt**;
- **Position**: Breiten- und Längengrad als Text (`48.85, 2.35`);
- **Licht** und **Ruhemodus** (nur bei Trackern, die sie unterstützen): steuerbare Schalter. Das Licht funktioniert nur, wenn der Tracker kürzlich gesehen wurde.

Die Cloud wird im gewählten Intervall gelesen; ein Tracker wird höchstens alle 10 Sekunden gelesen.

## Szenen und Dashboards

**Auslöser**

- **Tracker-Akku schwach**: Der Akku ist auf 20 % oder weniger gefallen (einmal pro Abfall). Variablen: Tracker-Name, Akku.
- **Ladestatus des Trackers geändert**: Der Tracker wurde an das Ladegerät gelegt oder abgenommen. Filter nach neuem Status; Variablen: Tracker-Name, Akku, Status.

**Aktionen**

- **Tracker aktualisieren**: Liest jetzt alle Tracker. Ausgabe: Anzahl der aktualisierten Tracker.
- **Tracker-Licht**: Schaltet das Licht eines Trackers ein oder aus.
- **Tracker-Ruhemodus**: Schaltet den Ruhemodus ein oder aus, um Akku zu sparen.

**Widget**

- **Haustier-Tracker**: Akku-Kacheln (live), Lade- und „kürzlich gesehen“-Status jedes Trackers und eine Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-fressnapf-tracker/issues).
