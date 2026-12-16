# Referencia de docker-compose.yml (rama Linux de 32 bits con LuaJIT)

Esta rama usa una imagen **Debian 12 (bookworm-slim)** con `bin=132` por defecto (LuaJIT x86 de 32 bits), paquete de 32 bits incluido y datos unificados en `/app/data`.

> Regla de hierro para ocultar mods: el servidor debe mostrar una lista “limpia / sin mods”, pero los mods funcionales deben seguir cargándose. Solo cambia en `modinfo.lua` los campos `client_only_mod = true`, `server_only_mod = false` y `server_filter_tags = {}`; **nunca** elimines el mod de `modoverrides.lua` y aplica el cambio a todas las copias (`mods/`, `ugc_mods/` de cada shard y la caché de Workshop). El panel lo reaplica automática e idempotentemente antes de cada inicio del mundo (`internal/service/modhide`). Los mods con `all_clients_require_mod = true` no se ocultan. Tras arrancar, verifica con `KnownModIndex:GetServerModNames()` que queden 0 mods y que el log siga mostrando `Loading mod:` y `current vm type: jit`.

```yaml
services:
  dst-admin-go:
    image: dst-admin-go:local-1.6.4-debian
    container_name: dst-admin-go
    init: true
    network_mode: host
    ulimits:
      stack: 67108864
      core: 0
    tmpfs:
      - /tmp:exec,mode:1777
    volumes:
      - /etc/localtime:/etc/localtime:ro
      - /data/dst/data:/app/data
      - /data/dst/steamcmd:/app/steamcmd
      - /data/dst/dst-dedicated-server:/app/dst-dedicated-server
      - /data/dst/mod:/app/mod
    restart: unless-stopped
```

- `/data/dst/data:/app/data` es obligatorio: contiene `dst_config`, partidas `DoNotStarveTogether/`, `backup/`, `mod/`, `password.txt` y la base de datos.
- `/app/dst-dedicated-server` es el juego; `/app/steamcmd` es SteamCMD; `/app/mod` corresponde a `mod_download_path`.
- Puerto web: 8082; puertos UDP del juego: 10999 (Master), 10998 (Caves), 10888 (comunicación Master).
- Usuario inicial `admin / 123456`; cámbialo al entrar y confirma `bin=132` en `/app/data/dst_config`.
- Tras actualizar DST, ejecuta:

  ```bash
  docker exec dst-admin-go bash /app/install-luajit.sh --repair --hide --selftest --no-set-bin
  ```

- El panel aplica la ocultación automáticamente antes de iniciar el mundo; verifica en la consola:

  ```lua
  local t=KnownModIndex:GetServerModNames()
  local n=0
  for _ in pairs(t) do n=n+1 end
  print("MODTEST mods="..n.." list="..table.concat(t,","))
  ```
