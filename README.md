# Bellota Royale

Juego local de estrategia en tiempo real para navegador. El perfil invitado y las partidas se conservan en IndexedDB. El combate no requiere cuenta. Las estadísticas proceden del cliente y no tienen verificación competitiva.

## Desarrollo

Con Node 24, ejecuta `npm ci` y `npm run dev`. Para probar la PWA de producción ejecuta `npm run build` y `npm run preview -- --port 4219 --strictPort`. Una vez instalado el service worker, se puede recargar sin conexión. Una versión nueva espera al cierre de las pestañas de la versión anterior.

- `npm run lint` ejecuta Oxlint.
- `npm test` comprueba el motor, las cartas, la campaña y la resolución de conflictos.
- `npx playwright install chromium` prepara el navegador de pruebas. Con la previsualización abierta, `npm run visual` inicia Chromium, comprueba recuperación sin conexión y genera capturas en `test-results/`. La variable URL permite cambiar el servidor de pruebas.

## Cómo jugar

Pulsa una carta o usa 1–5. Mantenla pulsada para abrir la ficha. Las tropas avanzan solas, las defensas tienen tres solares y los hechizos eligen objetivo. Esc pausa la partida. En mando, A, B, X, Y y RB activan la mano y Start abre la pausa. Usa la cruceta para recorrer los menús.

Cada jugador empieza con seis bellotas y recarga una cada 2,5 segundos. A partir del último minuto recarga al doble. Tras tres minutos igualados se juegan hasta 30 segundos a muerte súbita. La campaña desbloquea las 36 cartas restantes por ID y una arena por cada cinco victorias. Los desafíos se abren en orden. Entrenamiento permite probarlo todo sin puntuar.

## Arquitectura

- `src/catalog.ts` contiene las estadísticas, los tipos, el orden de desbloqueo y las reglas de desafíos. Los identificadores son índices persistentes desde cero. Para ampliar el catálogo hay que conservar los índices, ampliar los atlas y actualizar los límites del contrato del servidor.
- `src/engine.ts` simula un eje lógico de 0 a 100 en pasos de 50 ms. El estado contiene la semilla y las acciones pendientes. `src/ai.ts` toma decisiones a partir de sus cartas y del despliegue observable.
- `src/render.ts` proyecta la partida sobre PixiJS según la orientación. Las dos perspectivas comparten el estado. `src/Battle.tsx` controla el reloj, las entradas, la pausa y el guardado cada tres segundos.
- `src/save.ts` separa los perfiles por cuenta, conserva las escrituras sin conexión y reintenta al recuperar la red y cada 30 segundos fuera del combate. Ante revisiones incompatibles, se elige qué perfil conservar. Al cargar la nube sobre cambios pendientes se archiva la copia local. Perfil permite restaurarla.
- Los efectos WAV son de síntesis propia. Las ilustraciones se generaron para Bellota Royale. Las fuentes se empaquetan localmente con Fontsource.

## Publicación

La rama master ejecuta `.github/workflows/pages.yml`. Configura GitHub Pages con origen GitHub Actions y dominio personalizado bellotaroyale.alon.one, con el DNS dirigido a Pages y HTTPS habilitado. El artefacto incluye public/CNAME.

Para activar las cuentas, define las variables públicas de compilación VITE_API_URL (origen HTTPS de AlonAPI sin barra final), VITE_FIREBASE_API_KEY y VITE_FIREBASE_APP_ID (aplicación web del proyecto alonsoftware). En desarrollo se pueden indicar en .env.local. Autoriza el dominio de Pages en Firebase Authentication para Google. Nunca añadas una clave privada ni una cuenta de servicio al frontend. Sin configuración el juego funciona como invitado.

El módulo hermano en AlonApi/src/apis/bellotaroyale utiliza el middleware central y la base independiente bellotaroyale. El despliegue genérico desde main aplica la migración y valida salud, contrato y registro. Requiere conexión central, permisos de provisión y cobertura de copias de seguridad comprobados. Publica el módulo antes de habilitar la sincronización.
