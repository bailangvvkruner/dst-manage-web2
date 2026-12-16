# Preguntas frecuentes (FAQ) — rama Linux de 32 bits con LuaJIT

## Regla de hierro: ocultar mods (leer primero)

El panel mantiene la lista de mods del servidor “limpia / sin mods”, pero los mods funcionales deben seguir cargándose:

1. **Ocultar no es desinstalar**: no borres el mod de `modoverrides.lua`; si lo haces, su funcionalidad dejará de cargarse.
2. **Solo cambia tres campos de `modinfo.lua`**: `client_only_mod = true`, `server_only_mod = false`, `server_filter_tags = {}`.
3. **Solo oculta mods que los clientes no necesitan**: los que tienen `all_clients_require_mod = true` se omiten automáticamente.
4. **Cubre todas las copias**: `mods/`, `ugc_mods/` de cada shard y la caché de Workshop en `mod_download_path`.
5. **Reaplica antes de cada inicio del mundo**: Steam/el panel sobrescriben `modinfo.lua`; el panel nuevo ejecuta `internal/service/modhide` automáticamente antes de `Start`/`StartAll`.
6. **Verifica siempre después de arrancar**:
   - `KnownModIndex:GetServerModNames()` devuelve 0 mods;
   - el log sigue mostrando `Loading mod: ...` y las funciones del mod existen (p. ej. `type(gc_clean) == "function"`).
7. **Tras actualizar LuaJIT/DST**: ejecuta `docker exec dst-admin-go bash /app/install-luajit.sh --repair --hide --selftest --no-set-bin`.

## ¿Por qué no puedo instalar el entorno?

- La inyección de 32 bits requiere soporte de ELF de 32 bits en el host (`ld-linux.so.2`, glibc de 32 bits); Debian 12 y Ubuntu 20.04 funcionan.
- La imagen incluye `/app/packages/linux_x86_Mod.zip`; funciona sin conexión. No uses el paquete upstream de 64 bits `linux_Mod.zip` (requiere `GLIBC_2.38`/`GLIBCXX_3.4.32`, no carga aquí).
- Comprueba espacio en disco y que el directorio del juego esté montado con permisos de escritura.

## ¿Por qué no encuentro el servidor tras iniciarlo?

- Abre los puertos UDP: Master `10999`, Caves `10998`, comunicación Master `10888`; con `network_mode: host` se usan directamente en el host.
- Revisa que el log muestre `Online Server Started on port: 10999` / `10998`.
- Confirma versión de cliente, mods y token del clúster.

## ¿Por qué aparecen dos salas con el mismo nombre?

Suele haber un proceso antiguo o un inicio duplicado: detén todos los mundos en el panel, comprueba que no queden procesos DST (`screen -ls`, `ps`) y vuelve a iniciar. Revisa especialmente tras cambiar puertos/multimundo.

## ¿Puedo subir mi propia partida guardada?

Sí. Detén el mundo, haz copia de seguridad y copia la partida en `/app/data/DoNotStarveTogether/<cluster>/`; confirma que el nombre del clúster, shards y `cluster.ini`/`server.ini` coinciden antes de arrancar. No sobrescribas un mundo en ejecución.

## ¿Por qué, tras iniciar la sala, algunos mods no se instalan?

- Confirma que el mod está activo y sigue en `modoverrides.lua`; desactivarlo o borrar la entrada impide cargarlo.
- Busca `Loading mod: workshop-...` en el log: la lista vacía de `KnownModIndex:GetServerModNames()` es el resultado de la ocultación automática, no significa que no esté instalado.
- Los mods con `all_clients_require_mod = true` no se ocultan y el cliente también debe tenerlos.
- Si falla la descarga, revisa el montaje `/app/mod` y la red; actualiza con SteamCMD si hace falta.

## ¿Por qué no puedo conectarme al panel?

- Puerto TCP 8082; comprueba `docker compose ps`, puertos ocupados y firewall.
- Revisa `docker logs dst-admin-go`; confirma el montaje `/app/data` y que exista `password.txt`.
- Si olvidaste la contraseña, detén el contenedor, haz copia de seguridad y edita `/data/dst/data/password.txt`.

## Cómo obtener el token del juego

Genera el token de servidor dedicado DST en la página de tu cuenta Klei y escríbelo en `/app/data/DoNotStarveTogether/<cluster>/cluster_token.txt` (o configúralo en el panel). En varios servidores enlazados todos los mundos deben usar el mismo token; no lo publiques en repositorios.

## La sala no arranca

- Revisa `/app/data/DoNotStarveTogether/<cluster>/<shard>/server_log.txt` y `/app/dst-dedicated-server/data/unsafedata/ds_luajit_boot.log`.
- Comprueba `bin=132`, `Mode: 32-bit`, `x32` y `[luajit] current vm type: jit`.
- Si aparece `GLIBCXX_... not found` o una ruta de lanzador incorrecta, ejecuta `install-luajit.sh --repair --hide --selftest --no-set-bin`.
- Si el log muestra `current vm type: interpreter` o fallan mods, verifica que `Mod/signatures_server.json` corresponda al build `765779`; tras actualizar DST regenera la sección `linux-x86`.
- Si falta memoria, revisa RAM/swap del host; cada proceso de 32 bits tiene un límite de ~4 GiB de espacio de direcciones virtual.

## La sala indica que la versión actual del mod es demasiado antigua

Actualiza el mod: detén el mundo → actualiza/redescarga desde el panel → confirma que `/app/mod` y `ugc_mods/` tienen la misma versión. Reinicia el mundo; el panel volverá a ocultar los mods automáticamente. No borres entradas de `modoverrides.lua` durante la actualización.

## Modos de evento (Lavaarena / Quagmire / pesca marina / etc.)

Selecciona la plantilla/preset correspondiente en la configuración de la sala o edita `worldgenoverride.lua` según las instrucciones del evento y crea un mundo nuevo. Los mods funcionales siguen la regla de hierro: conserva `modoverrides.lua`, deja que el panel los oculte y verifica en el log `Loading mod:` y en consola `KnownModIndex:GetServerModNames()` vacío. Haz copia de seguridad antes de cambiar parámetros.
