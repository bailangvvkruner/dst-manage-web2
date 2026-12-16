# Tutorial: enlazar varios servidores de Don't Starve Together

Cuando una sola máquina no puede con varios mundos, reparte los mundos entre varias máquinas: el mundo principal en un servidor público y los secundarios en red local/otras máquinas.

> Regla de hierro para ocultar mods: todos los mundos de todas las máquinas deben aplicar la misma regla. Solo cambia en `modinfo.lua` a `client_only_mod = true`, `server_only_mod = false`, `server_filter_tags = {}`; **nunca** borres el mod de `modoverrides.lua` y cubre todas las copias (`mods/`, `ugc_mods/` de cada shard y caché de Workshop). El panel nuevo lo aplica automáticamente antes de iniciar cada mundo (`internal/service/modhide`); los mods con `all_clients_require_mod = true` se omiten. Tras arrancar, `KnownModIndex:GetServerModNames()` debe estar vacío en cada shard y el log debe seguir mostrando `Loading mod:`; en shards con LuaJIT de 32 bits confirma `[luajit] current vm type: jit`.

El puerto **master_port** del mundo principal debe abrirse en UDP; todos los mundos deben usar el mismo token de clúster.

## Ejemplo de topología

| Servidor | IP | Rol | IP pública |
| --- | --- | --- | --- |
| Mundo principal | 139.159.184.218 (ejemplo) | Master (superficie) | Necesaria |
| Mundo secundario 1 | 192.168.9.203 (ejemplo) | Secundario (cueva) | No necesaria |

![Untitled](misc/images/DontStarveServerMultipleMachinesSeriesTutorial/Untitled.png)

Con más de dos capas usa el mod 《多层世界选择器》; todos los `cluster_token.txt` deben coincidir y las versiones/mods deben ser lo más homogéneos posible.

## Configuración del mundo principal

En el panel del servidor público, configuración de sala → `全部` → multinivel/red:

- IP de enlace: `0.0.0.0`
- IP del mundo principal: IP pública (ejemplo `139.159.184.218`)
- Abre UDP para `master_port`
- Si usas contraseña de comunicación, debe coincidir en todos los mundos

![Untitled](misc/images/DontStarveServerMultipleMachinesSeriesTutorial/Untitled%201.png)

## Configuración del mundo secundario

En el panel local solo cambia IP de enlace e IP del mundo principal:

- IP de enlace: `127.0.0.1`
- IP del mundo principal: IP pública (ejemplo `139.159.184.218`)
- Contraseña de comunicación igual que el principal

![Untitled](misc/images/DontStarveServerMultipleMachinesSeriesTutorial/Untitled%202.png)

Cada máquina usa su propio `bin` (`bin=132` para LuaJIT x86 de 32 bits) y debe tener el juego con LuaJIT instalado; el panel ocultará los mods antes de arrancar.

## Orden de inicio

Inicia **mundo principal → secundario 1 → …**.

Log del principal:

```text
Validating portal[10] <-> <nil>[10] (inactive)
Server registered via geo DNS in ap-southeast-1
Sim paused
```

El secundario indica conexión correcta con:

```text
[Shard] secondary shard LUA is now ready!
Sim paused
```

![Untitled](misc/images/DontStarveServerMultipleMachinesSeriesTutorial/Untitled%203.png)

Comprueba en la consulta de servidores que todos los mundos están conectados.

## Notas importantes (regla de hierro incluida)

1. Mantén los mods iguales en todos los mundos (mods de misiones, cinco casillas, etc.); si no, pueden perderse objetos o dar errores al cambiar de mundo.
2. Todos los `cluster_token.txt` deben ser iguales; confirma que cada máquina ocultó sus mods automáticamente y que siguen cargando.
3. Al actualizar el juego hay que actualizar todas las máquinas; tras actualizar, ejecuta en cada una `install-luajit.sh --repair --hide --selftest --no-set-bin` o `Mod/install_linux.sh`.
4. Añadir/quitar mods requiere modificar y reiniciar todos los mundos; no borres entradas de `modoverrides.lua` para “ocultar”.
5. Los mundos secundarios no pueden abrir el celestial ni cambiar de personaje.
6. Tras arrancar, verifica `KnownModIndex:GetServerModNames()` vacío, log con `Loading mod:` y `current vm type: jit` en shards de 32 bits.

## Referencias

- https://atjiu.github.io/dstmod-tutorial/#/multi_dedicated_server
