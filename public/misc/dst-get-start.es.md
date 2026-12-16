# Tutorial de despliegue (panel Linux de 32 bits con LuaJIT)

## Reglas de hierro (recordar siempre)

- **Ocultar un mod no es desinstalarlo**: solo cambia en `modinfo.lua` a `client_only_mod = true`, `server_only_mod = false`, `server_filter_tags = {}`; **nunca** borres el mod de `modoverrides.lua`.
- Solo se ocultan mods que los clientes no necesitan; los que tienen `all_clients_require_mod = true` deben quedar visibles.
- Aplica el cambio a todas las copias (`mods/`, `ugc_mods/` de cada shard y caché de Workshop) y **reaplícalo antes de cada inicio del mundo**. El panel nuevo lo hace automáticamente con `internal/service/modhide`.
- Tras arrancar, verifica que `KnownModIndex:GetServerModNames()` devuelva 0 mods y que el log siga mostrando `Loading mod:` y `[luajit] current vm type: jit`.
- Después de una actualización/reinstalación de DST, restaura el lanzador LuaJIT con `docker exec dst-admin-go bash /app/install-luajit.sh --repair --hide --selftest --no-set-bin`.

## Despliegue en Linux (recomendado, LuaJIT x86 de 32 bits)

1. Prepara los directorios del host:

   ```bash
   mkdir -p /data/dst/{data,steamcmd,dst-dedicated-server,mod}
   ```

2. Crea `docker-compose.yml` como en [Docker-compose.es.md](Docker-compose.es.md); la imagen usa `bin=132` (LuaJIT x86 de 32 bits) por defecto.
3. Inicia:

   ```bash
   docker compose up -d
   ```

4. Abre `http://<host>:8082`, usuario inicial `admin / 123456`; cambia la contraseña al entrar.
5. Confirma el modo `132` (LuaJIT x86) en la configuración; si usas una imagen antigua o instalación manual:

   ```bash
   docker exec dst-admin-go bash /app/install-luajit.sh --arch 32 --hide --selftest --no-set-bin
   ```

6. Crea/importa el mundo, activa los mods funcionales necesarios (conserva las entradas de `modoverrides.lua`) e inicia todos los mundos.
7. Revisa el log: `Mode: 32-bit`, `AppVersion::GetArchitecture() x32`, `[luajit] current vm type: jit`; en la consola confirma que `KnownModIndex:GetServerModNames()` está vacío.

Tras actualizar el juego: detén todos los mundos → actualiza desde el panel → ejecuta `install-luajit.sh --repair --hide --selftest --no-set-bin` → inicia de nuevo (la ocultación automática se aplica antes de arrancar).

## Despliegue en Windows

Vídeo de bilibili:

<iframe src="//player.bilibili.com/player.html?isOutside=true&aid=115444711163259&bvid=BV1Jas2z5Ezs&cid=33433978928&p=1&autoplay=0" scrolling="no" border="0" frameborder="0" framespacing="0" allowfullscreen="true">
</iframe>

La inyección LuaJIT de 32 bits solo está disponible para servidores dedicados Linux; en Windows usa el servidor oficial.

## Despliegue en MacOS/arm64

Documentación: https://hub.docker.com/repository/docker/hujinbo23/dst-admin-go-arm64/general

## Preguntas frecuentes

### Los mods dejan de funcionar

- Comprueba que no borraste el mod de `modoverrides.lua`; ocultar solo modifica `modinfo.lua`.
- Reinicia el mundo y busca en el log `已自动隐藏模组:` / `启动前自动隐藏模组完成:`.
- Los mods con `all_clients_require_mod = true` no se ocultan.
- Si falla LuaJIT, revisa `ds_luajit_boot.log` (`load: OK`) y ejecuta `install-luajit.sh --repair --hide --selftest --no-set-bin`.

### Falla la actualización del juego

- Verifica permisos/espacio de SteamCMD en el host y detén todos los mundos antes de actualizar.
- Si queda atascado, haz copia de seguridad y reinstala/actualiza desde el panel; después restaura el lanzador LuaJIT.
