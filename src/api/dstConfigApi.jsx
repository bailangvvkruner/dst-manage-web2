import { http } from "../utils/http";

async function readDstConfigSync () {
    const url = '/api/dst/config'
    const data = await http.get(url)
    return data.data
}

async function writeDstConfigSync(params) {
    const url = '/api/dst/config'
    const data = await http.post(url, params)
    return data.data
}

async function getLuaJITStatus() {
    const url = '/api/dst/luajit/status'
    const {data} = await http.get(url, {params: {_t: Date.now()}})
    return data
}

async function installLuaJIT(params) {
    const url = '/api/dst/luajit/install'
    const {data} = await http.post(url, params, {timeout: 1000 * 60 * 60})
    return data
}

async function getKv (key) {
    const url = `/api/kv?key=${key}`
    const data = await http.get(url)
    return data.data
}

async function saveKv(params) {
    const url = '/api/kv'
    const data = await http.post(url, params)
    return data.data
}

export {
    readDstConfigSync,
    writeDstConfigSync,
    getLuaJITStatus,
    installLuaJIT,
    getKv,
    saveKv
}