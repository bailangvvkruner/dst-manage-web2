# Guía del Dedicated Server de Don't Starve Together (parámetros y argumentos)

Guía resumida para administrar servidores DST Linux de 32 bits con el panel `dst-admin-go` y LuaJIT x86 (`bin=132`).

> **Regla de hierro para ocultar mods**: el servidor debe mostrar una lista “limpia / sin mods” pero seguir cargando los mods funcionales. Modifica solo `modinfo.lua` con `client_only_mod = true`, `server_only_mod = false`, `server_filter_tags = {}`; **nunca** borres el mod de `modoverrides.lua`; aplica el cambio a `mods/`, a todos los `ugc_mods/<cluster>/<shard>/content/322330/*` y a la caché de Workshop; reaplícalo antes de cada inicio (el panel lo automatiza con `internal/service/modhide`); omite los mods con `all_clients_require_mod = true`. Tras arrancar comprueba `KnownModIndex:GetServerModNames()` vacío, `Loading mod:` en el log y `[luajit] current vm type: jit`.

## Estructura del Dedicated Server

```text
<game>/
├── bin/dontstarve_dedicated_server_nullrenderer       # ELF 32 bits (o lanzador LuaJIT)
├── bin/dontstarve_dedicated_server_nullrenderer_1     # ELF original tras instalar LuaJIT
├── bin/lib32/libInjector.so                           # shell LD_PRELOAD
├── mods/                                              # mods locales
├── ugc_mods/<cluster>/<shard>/content/322330/         # copias UGC por shard
└── data/unsafedata/ds_luajit_injector.path            # marcador de ruta del inyector
```

Datos del panel: `/app/data` → `dst_config`, `DoNotStarveTogether/`, `backup/`, `mod/`, `password.txt`, base de datos.

## `cluster.ini`

Sección `[MISC]`:

- `cluster_name`, `cluster_description`, `cluster_password`, `cluster_intention` (`cooperative`/`competitive`/`social`/`madness`), `game_mode` (`survival`/`endless`/`wilderness`), `max_players`, `pvp`, `pause_when_empty`, `vote_enabled`.

Sección `[SHARD]`:

- `shard_enabled = true` en multishard; `master_ip` (IP del Master), `master_port` (UDP, por defecto 10888), `cluster_key` (contraseña de comunicación entre shards), `bind_ip` (usualmente `0.0.0.0` en Master, `127.0.0.1` en secundarios), `name`, `id`.

Sección `[STEAM]`:

- `steam_group_only`, `steam_group_id`, `steam_group_admins`; el token del clúster va en `cluster_token.txt` junto a `cluster.ini`.

Sección `[NETWORK]`:

- `network_mode`: `internet` (LAN/WAN) o `local`; `lan_only_cluster`; `offline_cluster`; `tick_rate` (por defecto 15); `connection_timeout`.

Sección `[GAMEPLAY]`:

- `max_snapshots` (copias automáticas), `console_enabled`, `autosaver_enabled`, `vote_enabled`, `ghost_sanity_threshold`, `ghost_speed_mult`, `spawnmode`, etc. Algunos valores se sincronizan desde el Master a los shards.

## `server.ini`

Sección `[SHARD]`:

- `is_master = true|false`; `name`; `id` (número de shard, único); `shard_enabled`; `bind_ip`; `master_ip`; `master_port`; `cluster_key`.
- `server_port`: puerto UDP del juego (Master `10999`, Caves `10998` por defecto).
- `master_port`: solo relevante para comunicación entre shards.

Sección `[ACCOUNT]`:

- `encode_user_path = true`; la autenticación usa el token del clúster.

Sección `[STEAM]`:

- `master_server_port` y `authentication_port` (por defecto 27016/8766) para comunicación/autenticación del servidor.

## Argumentos de línea de comandos

```text
dontstarve_dedicated_server_nullrenderer \
  -console -cluster <ClusterName> -shard <Master|Caves> \
  -persistent_storage_root <storage> -conf_dir <conf> \
  -monitor_parent_process $$ -skip_update_server_mods
```

- `-cluster` y `-shard` seleccionan el clúster y el shard; deben coincidir con las carpetas de `DoNotStarveTogether`.
- `-persistent_storage_root` y `-conf_dir` controlan la ruta de datos (en la imagen: `/app/data`).
- `-console` habilita consola remota; `-skip_update_server_mods` evita que el servidor intente actualizar mods al arrancar (el panel los gestiona).
- Con LuaJIT, el lanzador `bin/dontstarve_dedicated_server_nullrenderer` ejecuta el ELF `..._1` con `LD_PRELOAD`/`LD_LIBRARY_PATH`; no llames directamente al ELF `_1` si quieres la inyección.

## Comandos y verificación útiles

- Chat/consola: `c_announce`, `c_save`, `c_shutdown()`, `c_rollback(n)`, `TheNet:GetServerIsFull()`, `TheNet:GetPlayerCount()`.
- Ocultación de mods: `KnownModIndex:GetServerModNames()` (debe devolver vacío) y `type(gc_clean)` para comprobar que el mod funcional sigue cargado.
- LuaJIT: el log debe mostrar `[luajit] current vm type: jit`; `jit`/`ffi` se eliminan de `_G` a propósito.
- Tras actualizar DST: `docker exec dst-admin-go bash /app/install-luajit.sh --repair --hide --selftest --no-set-bin` y reinicia los mundos.
