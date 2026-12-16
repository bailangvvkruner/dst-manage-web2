# Tutorial: crear un mundo multinivel en el panel dst-admin-go

Crear varios mundos (Master + varios Caves/secundarios) en el panel solo requiere añadir mundos, configurar el selector multinivel e iniciar todos los mundos. La imagen Linux de 32 bits con LuaJIT usa `bin=132` por defecto y funciona igual.

> Regla de hierro para ocultar mods: antes de iniciar el mundo, el panel aplica automáticamente `client_only_mod = true`, `server_only_mod = false` y `server_filter_tags = {}` a los mods que los clientes no necesitan, en todas las copias (`mods/`, `ugc_mods/` de cada shard y caché de Workshop). **No** borres mods de `modoverrides.lua` para “ocultarlos”; los mods con `all_clients_require_mod = true` no se ocultan. Tras arrancar, `KnownModIndex:GetServerModNames()` debe devolver 0 mods y el log debe seguir mostrando `Loading mod:`. Más detalles en `docs/mod-hiding.md` del repositorio del backend.

**Ejemplo: un bosque + dos cuevas (3 mundos).**

## 1. Añadir mundos

En configuración de la sala → configuración multinivel, añade dos mundos. El panel ya asigna puertos, ID y nombres en orden; solo confirma que no haya conflictos.

![Untitled](misc/images/DontStarveMultiWorldTotorial/Untitled.png)

Interfaz tras añadirlos:

![Untitled](misc/images/DontStarveMultiWorldTotorial/Untitled%201.png)

## 2. Configurar el selector multinivel

Abre la configuración del selector multinivel, completa ID de mundo, categoría, shard, etc. y guarda. El panel añadirá/activará el mod selector. El selector de mundo superior también permite “Todos los mundos (sincronizar)” para guardar cambios en todos a la vez.

![Untitled](misc/images/DontStarveMultiWorldTotorial/Untitled%202.png)

## 3. Iniciar todos los mundos

Pulsa “iniciar todos los mundos”. En el log debe aparecer el mod multinivel y la conexión de shards:

```text
Mod: workshop-1754389029 (多层世界选择器)	Loading modmain.lua
[Shard] Secondary shard 洞穴2(3) connected: [LAN] 127.0.0.1
[Shard] Secondary 洞穴2(3) ready!
World 3 is now connected
[SyncWorldSettings] Resyncing master world option ... to secondary shards.
```

Confirma también que LuaJIT de 32 bits sigue activo:

```text
Mode: 32-bit
AppVersion::GetArchitecture() x32
[luajit] current vm type: jit target vm type: jit
```

![Untitled](misc/images/DontStarveMultiWorldTotorial/Untitled%203.png)

## 4. Comprobar el número de mundos en línea

Abre la página de consulta de servidores y verifica que el número de capas/niveles coincide (2 shards secundarios + 1 principal = 3).

![Untitled](misc/images/DontStarveMultiWorldTotorial/Untitled%204.png)

## 5. Verificar la ocultación de mods (regla de hierro)

Envía a la consola screen de cada shard:

```lua
local t=KnownModIndex:GetServerModNames()
local n=0
for _ in pairs(t) do n=n+1 end
print("MODTEST mods="..n.." list="..table.concat(t,","))
```

Todos los shards deben mostrar `MODTEST mods=0 list=`, mientras el log sigue mostrando `Loading mod:` y `[luajit] current vm type: jit`.
