import {http} from "../utils/http";

export interface TmiItem {
    prefab: string;
    name: string;
    name_en?: string;
    category: string;
    real_prefab?: string;
    source: 'base' | 'mod';
    mod_id?: string;
    mod_name?: string;
    enabled: boolean;
    icon_prefab?: string;
}

export interface TmiCategoryMeta {
    key: string;
    count: number;
}

export interface TmiMod {
    id: string;
    name: string;
    version?: string;
    enabled: boolean;
    worlds?: Record<string, boolean>;
    prefabCount: number;
}

export interface TmiMeta {
    categories: TmiCategoryMeta[];
    mods: TmiMod[];
    total: number;
    baseCount: number;
    modCount: number;
}

export interface TmiSearchResponse {
    items: TmiItem[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    loadedAt: string;
}

export interface TmiCommandPayload {
    levelName: string;
    cmdType: string;
    uid?: string;
    prefab?: string;
    num?: number;
    message?: string;
    command?: string;
}

export interface TmiAutomationAction extends TmiCommandPayload {
    levelName?: string;
    delayMs?: number;
}

export interface TmiAutomationInput {
    name: string;
    levelName: string;
    targetUID?: string;
    cron: string;
    enabled: boolean;
    actions: TmiAutomationAction[];
}

export interface TmiAutomationTask extends TmiAutomationInput {
    id: number;
    clusterName: string;
    actions: TmiAutomationAction[];
    lastRunAt?: string | null;
    lastStatus?: string;
    lastError?: string;
    nextRunAt?: string | null;
}

const clusterHeaders = (cluster?: string) => ({Cluster: cluster || ''});

export async function getTmiMetaApi(cluster?: string): Promise<{ code: number; data: TmiMeta; msg: string }> {
    const resp = await http.get('/api/tmi/meta', {headers: clusterHeaders(cluster)});
    return resp.data;
}

export async function searchTmiApi(
    cluster: string | undefined,
    params: {
        keyword?: string;
        category?: string;
        mod?: string;
        enabled?: boolean;
        page?: number;
        pageSize?: number;
    }
): Promise<{ code: number; data: TmiSearchResponse; msg: string }> {
    const query = new URLSearchParams();
    if (params.keyword) query.set('keyword', params.keyword);
    if (params.category) query.set('category', params.category);
    if (params.mod) query.set('mod', params.mod);
    if (params.enabled) query.set('enabled', 'true');
    query.set('page', String(params.page || 1));
    query.set('pageSize', String(params.pageSize || 48));
    const resp = await http.get(`/api/tmi/search?${query.toString()}`, {headers: clusterHeaders(cluster)});
    return resp.data;
}

export async function refreshTmiApi(cluster?: string): Promise<{ code: number; data: TmiMeta; msg: string }> {
    const resp = await http.post('/api/tmi/refresh', {}, {headers: clusterHeaders(cluster)});
    return resp.data;
}

export async function executeTmiApi(
    cluster: string | undefined,
    payload: TmiCommandPayload
): Promise<{ code: number; msg: string; data?: unknown }> {
    const resp = await http.post('/api/tmi/execute', payload, {headers: clusterHeaders(cluster)});
    return resp.data;
}

export async function getTmiAutomationsApi(cluster?: string): Promise<{ code: number; data: TmiAutomationTask[]; msg: string }> {
    const resp = await http.get('/api/tmi/automation', {headers: clusterHeaders(cluster)});
    return resp.data;
}

export async function createTmiAutomationApi(
    cluster: string | undefined,
    input: TmiAutomationInput
): Promise<{ code: number; data: TmiAutomationTask; msg: string }> {
    const resp = await http.post('/api/tmi/automation', input, {headers: clusterHeaders(cluster)});
    return resp.data;
}

export async function updateTmiAutomationApi(
    cluster: string | undefined,
    id: number,
    input: TmiAutomationInput
): Promise<{ code: number; data: TmiAutomationTask; msg: string }> {
    const resp = await http.put(`/api/tmi/automation/${id}`, input, {headers: clusterHeaders(cluster)});
    return resp.data;
}

export async function deleteTmiAutomationApi(
    cluster: string | undefined,
    id: number
): Promise<{ code: number; msg: string }> {
    const resp = await http.delete(`/api/tmi/automation/${id}`, {headers: clusterHeaders(cluster)});
    return resp.data;
}

export async function toggleTmiAutomationApi(
    cluster: string | undefined,
    id: number,
    enabled: boolean
): Promise<{ code: number; data: TmiAutomationTask; msg: string }> {
    const resp = await http.post(`/api/tmi/automation/${id}/toggle`, {enabled}, {headers: clusterHeaders(cluster)});
    return resp.data;
}

export async function runTmiAutomationApi(
    cluster: string | undefined,
    id: number
): Promise<{ code: number; msg: string }> {
    const resp = await http.post(`/api/tmi/automation/${id}/run`, {}, {headers: clusterHeaders(cluster), timeout: 120000});
    return resp.data;
}

export function tmiIconUrl(prefab: string) {
    return `/api/tmi/icon/${encodeURIComponent(prefab)}`;
}
