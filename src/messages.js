// -----------------------------------------------------------------------------
// User-facing texts shown by the code (action results, widget rows, status),
// in the four languages of the integration. The core picks the user's one.
// -----------------------------------------------------------------------------

export const MESSAGES = {
  smsSent: {
    en: 'SMS sent. Enter the code you received in "Verify the SMS code".',
    fr: 'SMS envoyé. Saisissez le code reçu dans « Vérifier le code SMS ».',
    de: 'SMS gesendet. Geben Sie den Code unter „SMS-Code bestätigen“ ein.',
    es: 'SMS enviado. Introduzca el código en «Verificar el código SMS».',
  },
  invalidPhone: {
    en: 'Invalid phone number. Use the international format, e.g. +33612345678.',
    fr: 'Numéro invalide. Utilisez le format international, ex. +33612345678.',
    de: 'Ungültige Nummer. Verwenden Sie das internationale Format, z. B. +4915112345678.',
    es: 'Número no válido. Use el formato internacional, p. ej. +34612345678.',
  },
  noPendingLogin: {
    en: 'Request an SMS code first.',
    fr: "Demandez d'abord un code SMS.",
    de: 'Fordern Sie zuerst einen SMS-Code an.',
    es: 'Solicite primero un código SMS.',
  },
  invalidCode: {
    en: 'Wrong SMS code. Check it and try again.',
    fr: 'Code SMS incorrect. Vérifiez-le et réessayez.',
    de: 'Falscher SMS-Code. Prüfen Sie ihn und versuchen Sie es erneut.',
    es: 'Código SMS incorrecto. Compruébelo e inténtelo de nuevo.',
  },
  connectionFailed: {
    en: 'The Fressnapf cloud is unreachable, try again later.',
    fr: 'Le cloud Fressnapf est injoignable, réessayez plus tard.',
    de: 'Die Fressnapf-Cloud ist nicht erreichbar, versuchen Sie es später erneut.',
    es: 'La nube de Fressnapf no responde, inténtelo más tarde.',
  },
  loginFailed: {
    en: 'Fressnapf refused the request. Try again, or request a new SMS code.',
    fr: 'Fressnapf a refusé la requête. Réessayez ou demandez un nouveau code SMS.',
    de: 'Fressnapf hat die Anfrage abgelehnt. Versuchen Sie es erneut oder fordern Sie einen neuen Code an.',
    es: 'Fressnapf rechazó la solicitud. Inténtelo de nuevo o solicite un nuevo código.',
  },
  notLinked: {
    en: 'No Fressnapf account linked yet: see the integration configuration.',
    fr: "Aucun compte Fressnapf relié : voir la configuration de l'intégration.",
    de: 'Noch kein Fressnapf-Konto verbunden: siehe Konfiguration der Integration.',
    es: 'Ninguna cuenta Fressnapf vinculada: vea la configuración de la integración.',
  },
  linked: (count) => ({
    en: `Account linked: ${count} tracker(s) found. Add them from the Discovery tab.`,
    fr: `Compte relié : ${count} traceur(s) trouvé(s). Ajoutez-les depuis l'onglet Découverte.`,
    de: `Konto verbunden: ${count} Tracker gefunden. Fügen Sie sie im Tab „Erkennung“ hinzu.`,
    es: `Cuenta vinculada: ${count} localizador(es) encontrado(s). Añádalos desde Descubrimiento.`,
  }),
  initFailed: {
    en: 'Initialization failed, check the integration logs.',
    fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
    de: 'Initialisierung fehlgeschlagen, prüfen Sie die Logs der Integration.',
    es: 'Falló la inicialización, revise los registros de la integración.',
  },
  sessionExpired: {
    en: 'Fressnapf session expired: log in again from the configuration.',
    fr: 'Session Fressnapf expirée : reconnectez-vous depuis la configuration.',
    de: 'Fressnapf-Sitzung abgelaufen: melden Sie sich in der Konfiguration neu an.',
    es: 'Sesión de Fressnapf caducada: vuelva a iniciar sesión en la configuración.',
  },
  flashlightNeedsSeen: {
    en: 'The flashlight only works while the tracker was seen recently.',
    fr: 'La lampe ne fonctionne que si le traceur a été vu récemment.',
    de: 'Das Licht funktioniert nur, wenn der Tracker kürzlich gesehen wurde.',
    es: 'La linterna solo funciona si el localizador se vio recientemente.',
  },
  unknownTracker: {
    en: 'Unknown tracker.',
    fr: 'Traceur inconnu.',
    de: 'Unbekannter Tracker.',
    es: 'Localizador desconocido.',
  },
  refreshed: (count) => ({
    en: `${count} tracker(s) refreshed.`,
    fr: `${count} traceur(s) rafraîchi(s).`,
    de: `${count} Tracker aktualisiert.`,
    es: `${count} localizador(es) actualizado(s).`,
  }),
  // Widget texts
  seenRecently: {
    en: 'Seen recently',
    fr: 'Vu récemment',
    de: 'Kürzlich gesehen',
    es: 'Visto hace poco',
  },
  notSeenRecently: {
    en: 'Not seen lately',
    fr: 'Pas vu récemment',
    de: 'Länger nicht gesehen',
    es: 'Sin verse hace tiempo',
  },
  charging: { en: 'Charging', fr: 'En charge', de: 'Lädt', es: 'Cargando' },
  refresh: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
};
