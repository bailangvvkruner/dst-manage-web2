// @ts-ignore
import {http} from "../utils/http";

import {create} from 'zustand'

import {StateCreator} from 'zustand'

type Level = Record<string, any> // 替换成你的具体类型

interface LevelsStore {
    levels: Level[]
    getLevels: () => Level[]
    setLevels: (newLevels: Level[]) => void
    mergeLevels: (updates: Level[]) => void
    reFlushLevels: (cluster: string) => Promise<Level[]>
}

async function getLevelApi(cluster: string) {
    const url = '/api/cluster/level'
    const response = await http.get(url, {
        headers: {
            'Cluster': cluster,
        }
    })
    return response.data
}

// 假设这是从 API 获取数据的方法
const fetchLevelApi = async (cluster: string): Promise<Level[]> => {
    const levelResp = await getLevelApi(cluster)
    if (levelResp.code === 200) {
        return levelResp.data
    }
    return []
}

const store: StateCreator<LevelsStore> = (set, get) => ({
    levels: [],
    getLevels: () => get().levels,
    setLevels: (newLevels) => set({levels: newLevels}),
    // 用状态接口返回的少量字段更新现有世界，保留 server_ini / leveldataoverride
    // 等完整配置，避免轮询接口覆盖配置导致保存模组时清空世界配置。
    mergeLevels: (updates) => set((state) => {
        const prevByUuid = new Map(state.levels.map((item) => [item.uuid, item]))
        const seen = new Set()
        const merged = updates.map((update) => {
            seen.add(update.uuid)
            return {...(prevByUuid.get(update.uuid) || {}), ...update}
        })
        state.levels.forEach((item) => {
            if (!seen.has(item.uuid)) {
                merged.push(item)
            }
        })
        return {levels: merged}
    }),
    reFlushLevels: async (cluster: string) => {
        const newLevels = await fetchLevelApi(cluster)
        set({levels: newLevels})
        return newLevels
    }
})

export const useLevelsStore = create(store)