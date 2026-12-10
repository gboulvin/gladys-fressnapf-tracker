# Fressnapf Tracker

Localizadores GPS Fressnapf para mascotas: posición y batería. La integración lee sus localizadores desde la nube de Fressnapf (requiere acceso a internet) y los publica como dispositivos de Gladys.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Fressnapf Tracker** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Añada primero sus localizadores en la app de Fressnapf, con su cuenta Fressnapf Tracker. Después, en la pestaña **Configuración**:

1. Introduzca el teléfono de su cuenta Fressnapf (formato internacional, p. ej. `+34612345678`) y haga clic en **Solicitar un código SMS**.
2. Introduzca el código recibido por SMS y haga clic en **Verificar el código SMS**.
3. Si lo desea, ajuste el **intervalo de actualización** (de 60 a 3600 segundos, 300 por defecto).

La sesión se guarda en el contenedor de la integración (`/data`): no hace falta volver a iniciar sesión tras un reinicio.

## Uso

Abra la pestaña **Descubrimiento**: cada localizador aparece como un dispositivo que puede añadir. Sus funciones:

- **Batería** (%) y **Cargando**;
- **Posición**: latitud y longitud como texto (`48.85, 2.35`);
- **Linterna** y **Modo reposo** (solo en los localizadores que los admiten): interruptores controlables. La linterna solo funciona si el localizador se vio recientemente.

La nube se lee al intervalo elegido; un localizador nunca se lee más de una vez cada 10 segundos.

## Escenas y paneles

**Disparadores**

- **Batería del localizador baja**: la batería bajó al 20 % o menos (una vez por bajada). Variables: nombre del localizador, batería.
- **Carga del localizador modificada**: el localizador se puso en el cargador o se retiró. Filtro por nuevo estado; variables: nombre del localizador, batería, estado.

**Acciones**

- **Actualizar los localizadores**: lee todos los localizadores ahora. Salida: número de localizadores actualizados.
- **Linterna del localizador**: enciende o apaga la linterna de un localizador.
- **Modo reposo del localizador**: activa o desactiva el modo reposo para ahorrar batería.

**Widget**

- **Localizadores de mascotas**: tarjetas de batería (en directo), estado de carga y «visto hace poco» de cada localizador, y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-fressnapf-tracker/issues).
