import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {
    Button, Card, Empty, Input, InputNumber, message, Modal, Pagination, Select, Space, Spin,
    Switch, Tabs, Tag, Tooltip, Typography
} from "antd";
import {ReloadOutlined, SearchOutlined, ThunderboltOutlined} from "@ant-design/icons";
import {useTranslation} from "react-i18next";
import {useParams} from "react-router-dom";
import {ProCard} from "@ant-design/pro-components";
import {
    executeTmiApi, getTmiMetaApi, refreshTmiApi, searchTmiApi, TmiItem, TmiMeta, tmiIconUrl
} from "../../api/tmiApi";
import {getAllOnlinePlayersApi} from "../../api/onlinPlayerApi.ts";
import {useLevelsStore} from "../../store/useLevelsStore.tsx";
import {usePlayerListStore} from "../../store/usePlayerListStore.tsx";
import {getCategoryLabel} from "../../utils/translate.ts";
import TmiAutomation from "./TmiAutomation.tsx";
import {TMI_CONSOLE_OPERATIONS, TMI_QUICK_COMMANDS, commandOption} from "./tmiCommands.ts";
import "./TmiConsole.css";

const PAGE_SIZE = 48;
const {Text} = Typography;

const CATEGORY_ORDER = [
    'itemlist_base', 'itemlist_tool', 'itemlist_equip', 'itemlist_clothes', 'itemlist_food',
    'itemlist_cooking', 'itemlist_farming', 'itemlist_plant', 'itemlist_animal', 'itemlist_boss',
    'itemlist_follower', 'itemlist_ocean', 'itemlist_limited', 'itemlist_den', 'itemlist_building',
    'itemlist_sculpture', 'itemlist_natural', 'itemlist_ore', 'itemlist_material', 'itemlist_magic',
    'itemlist_props', 'itemlist_event', 'itemlist_gift', 'itemlist_puppet', 'itemlist_ruins',
    'itemlist_seeds', 'itemlist_rot', 'itemlist_beta'
];

function categorySortIndex(key: string) {
    const idx = CATEGORY_ORDER.indexOf(key);
    return idx === -1 ? 999 : idx;
}

export default function TooManyItemsPlus() {
    const {t} = useTranslation();
    const {cluster} = useParams();
    const levels = useLevelsStore((state) => state.levels);
    const playerList = usePlayerListStore((state) => state.playerList);
    const setPlayerList = usePlayerListStore((state) => state.setPlayerList);

    const [meta, setMeta] = useState<TmiMeta | null>(null);
    const [metaLoading, setMetaLoading] = useState(false);
    const [keyword, setKeyword] = useState('');
    const [debouncedKeyword, setDebouncedKeyword] = useState('');
    const [category, setCategory] = useState('all');
    const [modFilter, setModFilter] = useState('all');
    const [onlyEnabled, setOnlyEnabled] = useState(false);
    const [page, setPage] = useState(1);
    const [items, setItems] = useState<TmiItem[]>([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [searchLoading, setSearchLoading] = useState(false);
    const [reloadTick, setReloadTick] = useState(0);
    const [brokenIcons, setBrokenIcons] = useState<Set<string>>(new Set());
    const [executingPrefab, setExecutingPrefab] = useState<string | null>(null);
    const [quickLoading, setQuickLoading] = useState<string | null>(null);

    const levelOptions = useMemo(() => {
        if (levels && levels.length > 0) {
            return levels.map((lv) => ({value: lv.key, label: `${lv.levelName} (${lv.key})`}));
        }
        return [
            {value: 'Master', label: '森林 (Master)'},
            {value: 'Caves', label: '洞穴 (Caves)'},
        ];
    }, [levels]);

    const [levelName, setLevelName] = useState('Master');
    const [uid, setUid] = useState<string | undefined>(undefined);
    const [operation, setOperation] = useState('generate');
    const [num, setNum] = useState<number>(1);

    const [announceOpen, setAnnounceOpen] = useState(false);
    const [announceText, setAnnounceText] = useState('');

    const requestSeq = useRef(0);

    // 在线玩家
    useEffect(() => {
        getAllOnlinePlayersApi(cluster || '')
            .then((resp) => {
                if (resp.code === 200 && Array.isArray(resp.data)) {
                    setPlayerList(resp.data);
                    if (resp.data.length > 0) {
                        setUid((prev) => {
                            if (prev && resp.data.some((p: any) => p.kuId === prev)) return prev;
                            return resp.data[0].kuId;
                        });
                    }
                }
            })
            .catch(() => {
                // 没有在线玩家不影响物品搜索
            });
    }, [cluster, setPlayerList]);

    // 世界默认选择
    useEffect(() => {
        if (levels && levels.length > 0) {
            setLevelName((prev) => {
                if (prev && levels.some((lv) => lv.key === prev)) return prev;
                return levels[0].key;
            });
        }
    }, [levels]);

    const loadMeta = useCallback(async (force = false) => {
        setMetaLoading(true);
        try {
            const resp = force ? await refreshTmiApi(cluster) : await getTmiMetaApi(cluster);
            if (resp.code === 200) {
                setMeta(resp.data);
                setReloadTick((v) => v + 1);
            } else {
                message.error(resp.msg || t('tmi.loadMetaFailed'));
            }
        } catch {
            message.error(t('tmi.loadMetaFailed'));
        } finally {
            setMetaLoading(false);
        }
    }, [cluster, t]);

    useEffect(() => {
        loadMeta(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cluster]);

    // 搜索防抖
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedKeyword(keyword.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [keyword]);

    useEffect(() => {
        setPage(1);
    }, [category, modFilter, onlyEnabled]);

    useEffect(() => {
        let alive = true;
        const seq = ++requestSeq.current;
        setSearchLoading(true);
        searchTmiApi(cluster, {
            keyword: debouncedKeyword,
            category,
            mod: modFilter,
            enabled: onlyEnabled,
            page,
            pageSize: PAGE_SIZE,
        })
            .then((resp) => {
                if (!alive || seq !== requestSeq.current) return;
                if (resp.code === 200) {
                    setItems(resp.data.items || []);
                    setTotal(resp.data.total || 0);
                    setTotalPages(resp.data.totalPages || 0);
                } else {
                    message.error(resp.msg || t('tmi.searchFailed'));
                }
            })
            .catch(() => {
                if (alive && seq === requestSeq.current) {
                    message.error(t('tmi.searchFailed'));
                }
            })
            .finally(() => {
                if (alive && seq === requestSeq.current) {
                    setSearchLoading(false);
                }
            });
        return () => {
            alive = false;
        };
    }, [cluster, debouncedKeyword, category, modFilter, onlyEnabled, page, reloadTick, t]);

    const categoryOptions = useMemo(() => {
        const counts = new Map<string, number>();
        (meta?.categories || []).forEach((c) => {
            if (c.key === 'itemlist_mod') return;
            counts.set(c.key, c.count);
        });
        const baseCats = [...counts.keys()]
            .filter((k) => k !== 'mod')
            .sort((a, b) => categorySortIndex(a) - categorySortIndex(b) || a.localeCompare(b));
        const options: { value: string; label: string }[] = [
            {value: 'all', label: `${t('tmi.category.all')} (${meta?.total ?? 0})`},
        ];
        if (counts.has('mod')) {
            options.push({value: 'mod', label: `${t('tmi.category.mod')} (${counts.get('mod')})`});
        }
        options.push({value: 'base', label: `${t('tmi.category.baseOnly')} (${meta?.baseCount ?? 0})`});
        baseCats.forEach((key) => {
            options.push({
                value: key,
                label: `${getCategoryLabel(key)} (${counts.get(key)})`,
            });
        });
        return options;
    }, [meta, t]);

    const modOptions = useMemo(() => {
        const options: { value: string; label: string }[] = [
            {value: 'all', label: t('tmi.modFilter.all')},
            {value: 'base', label: t('tmi.modFilter.base')},
        ];
        (meta?.mods || []).forEach((m) => {
            options.push({
                value: m.id,
                label: `${m.name} (${m.prefabCount})${m.enabled ? '' : ` · ${t('tmi.modFilter.disabled')}`}`,
            });
        });
        return options;
    }, [meta, t]);

    const selectedOperation = commandOption(operation);
    const numLabel = operation === 'deleteItem' ? t('tmi.field.radius') : t('tmi.field.count');

    const runExecute = useCallback(async (payload: {
        cmdType: string;
        prefab?: string;
        num?: number;
        message?: string;
        command?: string;
    }) => {
        const op = commandOption(payload.cmdType);
        const needsPlayer = ['generate', 'teleport', 'deleteItem', 'deleteAround', 'health', 'hunger',
            'sanity', 'resurrect', 'kill', 'despawn', 'godMode', 'creativeMode', 'oneHitKill',
            'invisible', 'clearInventory', 'revealMap'].includes(payload.cmdType);
        if (needsPlayer && !uid) {
            message.warning(t('tmi.noPlayer'));
            return false;
        }
        if (op.needsPrefab && !payload.prefab) {
            message.warning(t('tmi.prefabRequired'));
            return false;
        }
        try {
            const resp = await executeTmiApi(cluster, {
                levelName,
                uid: needsPlayer ? uid : undefined,
                cmdType: payload.cmdType,
                prefab: payload.prefab,
                num: payload.num,
                message: payload.message,
                command: payload.command,
            });
            if (resp.code === 200) {
                return true;
            }
            message.error(resp.msg || t('tmi.executeFailed'));
            return false;
        } catch {
            message.error(t('tmi.executeFailed'));
            return false;
        }
    }, [cluster, levelName, uid, t]);

    const runItem = async (item: TmiItem) => {
        if (executingPrefab) return;
        setExecutingPrefab(item.prefab);
        const ok = await runExecute({
            cmdType: operation,
            prefab: item.prefab,
            num: operation === 'deleteItem' ? num : (operation === 'generate' ? num : undefined),
        });
        if (ok) {
            message.success(t('tmi.executeSuccess', {name: item.name || item.prefab}));
        }
        setExecutingPrefab(null);
    };

    const runQuick = async (cmd: { cmdType: string; num?: number; labelKey: string }) => {
        if (quickLoading) return;
        setQuickLoading(cmd.cmdType);
        const ok = await runExecute({cmdType: cmd.cmdType, num: cmd.num});
        if (ok) {
            message.success(t('tmi.executeSuccess', {name: t(cmd.labelKey)}));
        }
        setQuickLoading(null);
    };

    const sendAnnounce = async () => {
        if (!announceText.trim()) {
            message.warning(t('tmi.cmd.announceRequired'));
            return;
        }
        const ok = await runExecute({cmdType: 'announce', message: announceText.trim()});
        if (ok) {
            message.success(t('tmi.announceSuccess'));
            setAnnounceOpen(false);
            setAnnounceText('');
        }
    };

    const renderIcon = (item: TmiItem) => {
        const iconPrefab = item.icon_prefab || item.prefab;
        if (brokenIcons.has(iconPrefab)) {
            return <span className="tmi-icon-placeholder">{(item.name || item.prefab).slice(0, 2)}</span>;
        }
        return (
            <img
                src={tmiIconUrl(iconPrefab)}
                alt={item.name}
                loading="lazy"
                onError={() => {
                    setBrokenIcons((prev) => {
                        const next = new Set(prev);
                        next.add(iconPrefab);
                        return next;
                    });
                }}
            />
        );
    };

    const consolePanel = (
        <div>
            <Card size="small" style={{marginBottom: 12}}>
                <div className="tmi-toolbar">
                    <Space size={8} wrap>
                        <Text type="secondary">{t('tmi.world')}</Text>
                        <Select
                            style={{width: 170}}
                            value={levelName}
                            onChange={setLevelName}
                            options={levelOptions}
                        />
                    </Space>
                    <Space size={8} wrap>
                        <Text type="secondary">{t('tmi.player')}</Text>
                        <Select
                            style={{width: 200}}
                            value={uid}
                            onChange={setUid}
                            allowClear
                            placeholder={t('tmi.noPlayer')}
                            options={playerList.map((p) => ({
                                value: p.kuId,
                                label: `${p.name} (${p.kuId})`,
                            }))}
                            notFoundContent={<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('tmi.noPlayer')}/>}
                        />
                    </Space>
                    <Space size={8} wrap>
                        <Text type="secondary">{t('tmi.operation')}</Text>
                        <Select
                            style={{width: 190}}
                            value={operation}
                            onChange={(v) => {
                                setOperation(v);
                                const opt = TMI_CONSOLE_OPERATIONS.find((o) => o.value === v);
                                setNum(opt?.defaultNum || 1);
                            }}
                            options={TMI_CONSOLE_OPERATIONS.map((o) => ({
                                value: o.value,
                                label: t(o.labelKey),
                            }))}
                        />
                    </Space>
                    {selectedOperation.needsNum ? (
                        <Space size={8}>
                            <Text type="secondary">{numLabel}</Text>
                            <InputNumber style={{width: 100}} min={1} max={999} value={num}
                                         onChange={(v) => setNum(v || 1)}/>
                        </Space>
                    ) : null}
                </div>
                <div className="tmi-toolbar" style={{marginTop: 10}}>
                    <Space size={6} wrap>
                        <ThunderboltOutlined/>
                        {TMI_QUICK_COMMANDS.map((q) => (
                            <Button
                                key={q.cmdType}
                                size="small"
                                loading={quickLoading === q.cmdType}
                                disabled={q.needsPlayer && !uid}
                                onClick={() => runQuick(q)}
                            >
                                {t(q.labelKey)}
                            </Button>
                        ))}
                        <Button size="small" onClick={() => setAnnounceOpen(true)}>
                            {t('tmi.quick.announce')}
                        </Button>
                    </Space>
                </div>
            </Card>

            <Card size="small">
                <div className="tmi-toolbar">
                    <Input
                        style={{width: 300}}
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        onPressEnter={() => {
                            setDebouncedKeyword(keyword.trim());
                            setPage(1);
                        }}
                        placeholder={t('tmi.searchPlaceholder')}
                        prefix={<SearchOutlined/>}
                        allowClear
                    />
                    <Select
                        style={{width: 230}}
                        value={category}
                        onChange={setCategory}
                        options={categoryOptions}
                        showSearch
                        optionFilterProp="label"
                    />
                    <Select
                        style={{width: 230}}
                        value={modFilter}
                        onChange={setModFilter}
                        options={modOptions}
                        showSearch
                        optionFilterProp="label"
                    />
                    <Space size={6}>
                        <Switch size="small" checked={onlyEnabled} onChange={setOnlyEnabled}/>
                        <Text type="secondary">{t('tmi.onlyEnabled')}</Text>
                    </Space>
                    <Button icon={<ReloadOutlined/>} loading={metaLoading} onClick={() => loadMeta(true)}>
                        {t('tmi.refresh')}
                    </Button>
                    <Text type="secondary">
                        {t('tmi.totalCount', {total, modCount: meta?.modCount ?? 0})}
                    </Text>
                </div>

                {searchLoading ? (
                    <div style={{padding: 48, textAlign: 'center'}}><Spin/></div>
                ) : items.length === 0 ? (
                    <Empty style={{marginTop: 32}} description={t('tmi.noItems')}/>
                ) : (
                    <div className="tmi-grid">
                        {items.map((item) => {
                            const opLabel = t(selectedOperation.labelKey);
                            const title = `${item.name || item.prefab}\n${item.prefab}${item.mod_name ? `\n${t('tmi.mod')}: ${item.mod_name}` : ''}\n${t('tmi.clickTo', {operation: opLabel})}`;
                            return (
                                <Tooltip key={`${item.source}-${item.mod_id || ''}-${item.prefab}`} title={<span style={{whiteSpace: 'pre-line'}}>{title}</span>}>
                                    <div className="tmi-card" onClick={() => runItem(item)}>
                                        <div className="tmi-icon">{renderIcon(item)}</div>
                                        <div className="tmi-info">
                                            <div className="tmi-name">{item.name || item.prefab}</div>
                                            <div className="tmi-prefab">{item.prefab}</div>
                                            <div className="tmi-tags">
                                                <Tag color={item.source === 'mod' ? 'geekblue' : 'default'}>
                                                    {item.source === 'mod' ? (item.mod_name || t('tmi.mod')) : getCategoryLabel(item.category)}
                                                </Tag>
                                                {item.source === 'mod' && !item.enabled ? (
                                                    <Tag color="default">{t('tmi.modFilter.disabled')}</Tag>
                                                ) : null}
                                            </div>
                                        </div>
                                        {executingPrefab === item.prefab ? <Spin size="small"/> : null}
                                    </div>
                                </Tooltip>
                            );
                        })}
                    </div>
                )}

                {total > PAGE_SIZE ? (
                    <div style={{display: 'flex', justifyContent: 'flex-end', marginTop: 16}}>
                        <Pagination
                            current={page}
                            pageSize={PAGE_SIZE}
                            total={total}
                            totalPages={totalPages}
                            showSizeChanger={false}
                            onChange={setPage}
                        />
                    </div>
                ) : null}
            </Card>

            <Modal
                open={announceOpen}
                title={t('tmi.quick.announce')}
                onCancel={() => setAnnounceOpen(false)}
                onOk={sendAnnounce}
                okText={t('tmi.send')}
            >
                <Input.TextArea
                    rows={3}
                    value={announceText}
                    onChange={(e) => setAnnounceText(e.target.value)}
                    placeholder={t('tmi.cmd.announcePlaceholder')}
                />
            </Modal>
        </div>
    );

    return (
        <ProCard>
            <Tabs
                items={[
                    {
                        key: 'console',
                        label: t('tmi.tab.console'),
                        children: consolePanel,
                    },
                    {
                        key: 'automation',
                        label: t('tmi.tab.automation'),
                        children: <TmiAutomation cluster={cluster} levels={levels || []}/>,
                    },
                ]}
            />
        </ProCard>
    );
}
