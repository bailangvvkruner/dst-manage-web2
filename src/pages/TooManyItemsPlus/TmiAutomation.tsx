import {useEffect, useMemo, useRef, useState} from "react";
import {
    AutoComplete, Button, Card, Empty, Form, Input, InputNumber, message, Modal, Popconfirm,
    Select, Space, Switch, Tag, Tooltip, Typography
} from "antd";
import {DeleteOutlined, EditOutlined, PlusOutlined, PlayCircleOutlined, ReloadOutlined} from "@ant-design/icons";
import {useTranslation} from "react-i18next";
import {
    createTmiAutomationApi, deleteTmiAutomationApi, getTmiAutomationsApi, runTmiAutomationApi,
    searchTmiApi, TmiAutomationAction, TmiAutomationTask, toggleTmiAutomationApi, updateTmiAutomationApi
} from "../../api/tmiApi";
import {usePlayerListStore} from "../../store/usePlayerListStore.tsx";
import {commandOption, SEASON_OPTIONS, TMI_AUTOMATION_COMMANDS} from "./tmiCommands.ts";

const {Text} = Typography;

interface LevelOption {
    key: string;
    levelName: string;
}

interface Props {
    cluster?: string;
    levels: LevelOption[];
}

function PrefabAutoComplete({cluster, value, onChange, placeholder}: {
    cluster?: string;
    value?: string;
    onChange?: (v: string) => void;
    placeholder?: string;
}) {
    const [options, setOptions] = useState<{ value: string; label: string }[]>([]);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const seqRef = useRef(0);

    const search = (text: string) => {
        if (timerRef.current) clearTimeout(timerRef.current);
        const seq = ++seqRef.current;
        timerRef.current = setTimeout(async () => {
            try {
                const resp = await searchTmiApi(cluster, {keyword: text, page: 1, pageSize: 30});
                if (seq !== seqRef.current) return;
                const items = resp?.data?.items || [];
                setOptions(items.map((item) => ({
                    value: item.prefab,
                    label: `${item.name || item.prefab} (${item.prefab})${item.mod_name ? ` · ${item.mod_name}` : ''}`,
                })));
            } catch {
                // ignore autocomplete errors
            }
        }, 250);
    };

    useEffect(() => () => {
        if (timerRef.current) clearTimeout(timerRef.current);
    }, []);

    return (
        <AutoComplete
            value={value}
            onChange={(v) => onChange?.(v)}
            onSearch={search}
            options={options}
            placeholder={placeholder}
            allowClear
            style={{width: 260}}
        />
    );
}

export default function TmiAutomation({cluster, levels}: Props) {
    const {t} = useTranslation();
    const playerList = usePlayerListStore((state) => state.playerList);
    const [tasks, setTasks] = useState<TmiAutomationTask[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<TmiAutomationTask | null>(null);
    const [runningId, setRunningId] = useState<number | null>(null);
    const [form] = Form.useForm();

    const levelOptions = useMemo(() => {
        if (levels && levels.length > 0) {
            return levels.map((lv) => ({value: lv.key, label: `${lv.levelName} (${lv.key})`}));
        }
        return [
            {value: 'Master', label: '森林 (Master)'},
            {value: 'Caves', label: '洞穴 (Caves)'},
        ];
    }, [levels]);

    const loadTasks = async () => {
        setLoading(true);
        try {
            const resp = await getTmiAutomationsApi(cluster);
            if (resp.code === 200) {
                setTasks(resp.data || []);
            } else {
                message.error(resp.msg || t('tmi.automation.loadFailed'));
            }
        } catch {
            message.error(t('tmi.automation.loadFailed'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTasks();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cluster]);

    const openCreate = () => {
        setEditing(null);
        form.resetFields();
        form.setFieldsValue({
            name: '',
            levelName: levelOptions[0]?.value || 'Master',
            targetUID: undefined,
            cron: '*/30 * * * *',
            enabled: true,
            actions: [{cmdType: 'generate', prefab: '', num: 1, delayMs: 0}],
        });
        setModalOpen(true);
    };

    const openEdit = (task: TmiAutomationTask) => {
        setEditing(task);
        form.setFieldsValue({
            name: task.name,
            levelName: task.levelName,
            targetUID: task.targetUID || undefined,
            cron: task.cron,
            enabled: task.enabled,
            actions: (task.actions || []).map((a) => ({...a})),
        });
        setModalOpen(true);
    };

    const submit = async () => {
        try {
            const values = await form.validateFields();
            const payload = {
                name: values.name,
                levelName: values.levelName,
                targetUID: values.targetUID || '',
                cron: values.cron,
                enabled: !!values.enabled,
                actions: (values.actions || []).map((a: TmiAutomationAction) => ({
                    cmdType: a.cmdType,
                    prefab: a.prefab || '',
                    num: a.num || 0,
                    message: a.message || '',
                    command: a.command || '',
                    delayMs: a.delayMs || 0,
                    uid: a.uid || '',
                })),
            };
            setSaving(true);
            const resp = editing
                ? await updateTmiAutomationApi(cluster, editing.id, payload)
                : await createTmiAutomationApi(cluster, payload);
            if (resp.code === 200) {
                message.success(editing ? t('tmi.automation.updated') : t('tmi.automation.created'));
                setModalOpen(false);
                await loadTasks();
            } else {
                message.error(resp.msg || t('tmi.automation.saveFailed'));
            }
        } catch (e: any) {
            if (e?.errorFields) return;
            message.error(t('tmi.automation.saveFailed'));
        } finally {
            setSaving(false);
        }
    };

    const toggle = async (task: TmiAutomationTask, enabled: boolean) => {
        try {
            const resp = await toggleTmiAutomationApi(cluster, task.id, enabled);
            if (resp.code === 200) {
                setTasks((prev) => prev.map((x) => x.id === task.id ? resp.data : x));
            } else {
                message.error(resp.msg || t('tmi.automation.saveFailed'));
            }
        } catch {
            message.error(t('tmi.automation.saveFailed'));
        }
    };

    const remove = async (task: TmiAutomationTask) => {
        try {
            const resp = await deleteTmiAutomationApi(cluster, task.id);
            if (resp.code === 200) {
                message.success(t('tmi.automation.deleted'));
                await loadTasks();
            } else {
                message.error(resp.msg || t('tmi.automation.deleteFailed'));
            }
        } catch {
            message.error(t('tmi.automation.deleteFailed'));
        }
    };

    const runNow = async (task: TmiAutomationTask) => {
        setRunningId(task.id);
        try {
            const resp = await runTmiAutomationApi(cluster, task.id);
            if (resp.code === 200) {
                message.success(t('tmi.automation.runSuccess'));
            } else {
                message.error(resp.msg || t('tmi.automation.runFailed'));
            }
            await loadTasks();
        } catch {
            message.error(t('tmi.automation.runFailed'));
        } finally {
            setRunningId(null);
        }
    };

    const playerOptions = playerList.map((p) => ({
        value: p.kuId,
        label: `${p.name || p.kuId} (${p.kuId})`,
    }));

    const formatTime = (value?: string | null) => {
        if (!value) return '-';
        try {
            return new Date(value).toLocaleString();
        } catch {
            return value;
        }
    };

    const cronPresets = [
        {label: '*/5 * * * *', value: '*/5 * * * *'},
        {label: '*/30 * * * *', value: '*/30 * * * *'},
        {label: '0 * * * *', value: '0 * * * *'},
        {label: '0 8 * * *', value: '0 8 * * *'},
        {label: '0 0 * * *', value: '0 0 * * *'},
    ];

    return (
        <div>
            <Space style={{marginBottom: 16}} wrap>
                <Button type="primary" icon={<PlusOutlined/>} onClick={openCreate}>
                    {t('tmi.automation.add')}
                </Button>
                <Button icon={<ReloadOutlined/>} loading={loading} onClick={loadTasks}>
                    {t('tmi.refresh')}
                </Button>
                <Text type="secondary">{t('tmi.automation.tip')}</Text>
            </Space>

            {tasks.length === 0 && !loading ? (
                <Empty description={t('tmi.automation.empty')}/>
            ) : (
                <div className="tmi-automation-list">
                    {tasks.map((task) => (
                        <Card key={task.id} size="small" style={{marginBottom: 12}}
                              title={
                                  <Space wrap>
                                      <span>{task.name}</span>
                                      <Tag color="blue">{task.levelName}</Tag>
                                      <Tag color={task.enabled ? 'green' : 'default'}>
                                          {task.enabled ? t('tmi.automation.enabled') : t('tmi.automation.disabled')}
                                      </Tag>
                                      {task.targetUID ? <Tag>{task.targetUID}</Tag> : null}
                                  </Space>
                              }
                              extra={
                                  <Space wrap>
                                      <Switch checked={task.enabled} onChange={(v) => toggle(task, v)}/>
                                      <Button size="small" icon={<PlayCircleOutlined/>}
                                              loading={runningId === task.id}
                                              onClick={() => runNow(task)}>
                                          {t('tmi.automation.runNow')}
                                      </Button>
                                      <Button size="small" icon={<EditOutlined/>} onClick={() => openEdit(task)}>
                                          {t('tmi.edit')}
                                      </Button>
                                      <Popconfirm title={t('tmi.automation.confirmDelete')} onConfirm={() => remove(task)}>
                                          <Button size="small" danger icon={<DeleteOutlined/>}>
                                              {t('tmi.delete')}
                                          </Button>
                                      </Popconfirm>
                                  </Space>
                              }>
                            <Space direction="vertical" size={6} style={{width: '100%'}}>
                                <Space wrap>
                                    <Text type="secondary">Cron:</Text>
                                    <Tag>{task.cron}</Tag>
                                    <Text type="secondary">{t('tmi.automation.nextRun')}:</Text>
                                    <span>{formatTime(task.nextRunAt)}</span>
                                    <Text type="secondary">{t('tmi.automation.lastRun')}:</Text>
                                    <span>{formatTime(task.lastRunAt)}</span>
                                    {task.lastStatus ? (
                                        <Tooltip title={task.lastError || ''}>
                                            <Tag color={task.lastStatus === 'success' ? 'green' : 'red'}>
                                                {task.lastStatus === 'success' ? t('tmi.automation.statusSuccess') : t('tmi.automation.statusError')}
                                            </Tag>
                                        </Tooltip>
                                    ) : null}
                                </Space>
                                <Space wrap>
                                    {(task.actions || []).map((a, idx) => (
                                        <Tag key={idx} color={a.cmdType === 'announce' || a.cmdType === 'raw' ? 'orange' : 'processing'}>
                                            {idx + 1}. {t(commandOption(a.cmdType).labelKey)}
                                            {a.prefab ? ` [${a.prefab}${a.num ? ` ×${a.num}` : ''}]` : ''}
                                            {a.cmdType === 'announce' ? ` ${a.message}` : ''}
                                            {a.delayMs ? ` +${a.delayMs}ms` : ''}
                                        </Tag>
                                    ))}
                                </Space>
                                {task.lastError ? <Text type="danger">{task.lastError}</Text> : null}
                            </Space>
                        </Card>
                    ))}
                </div>
            )}

            <Modal
                open={modalOpen}
                title={editing ? t('tmi.automation.edit') : t('tmi.automation.add')}
                onCancel={() => setModalOpen(false)}
                onOk={submit}
                confirmLoading={saving}
                width={900}
                destroyOnClose
            >
                <Form form={form} layout="vertical">
                    <Space wrap size={16}>
                        <Form.Item name="name" label={t('tmi.automation.name')}
                                   rules={[{required: true, message: t('tmi.automation.nameRequired')}]}>
                            <Input style={{width: 240}} maxLength={100}/>
                        </Form.Item>
                        <Form.Item name="levelName" label={t('tmi.world')} rules={[{required: true}]}>
                            <Select style={{width: 200}} options={levelOptions}/>
                        </Form.Item>
                        <Form.Item name="cron" label={t('tmi.automation.cron')}
                                   rules={[{required: true, message: t('tmi.automation.cronRequired')}]}>
                            <Input style={{width: 220}} placeholder="*/30 * * * *"/>
                        </Form.Item>
                        <Form.Item name="enabled" label={t('tmi.automation.enabled')} valuePropName="checked">
                            <Switch/>
                        </Form.Item>
                    </Space>
                    <Space wrap style={{marginBottom: 8}}>
                        <Text type="secondary">{t('tmi.automation.cronPresets')}:</Text>
                        {cronPresets.map((p) => (
                            <Tag key={p.value} style={{cursor: 'pointer'}}
                                 onClick={() => form.setFieldValue('cron', p.value)}>{p.label}</Tag>
                        ))}
                    </Space>
                    <Form.Item name="targetUID" label={t('tmi.automation.targetPlayer')}
                               extra={t('tmi.automation.targetPlayerTip')}>
                        <Select allowClear showSearch style={{width: 360}}
                                options={playerOptions}
                                placeholder={t('tmi.automation.autoFirstPlayer')}/>
                    </Form.Item>

                    <Form.List name="actions">
                        {(fields, {add, remove}) => (
                            <div>
                                <div style={{marginBottom: 8, fontWeight: 600}}>{t('tmi.automation.actions')}</div>
                                {fields.map(({key, name, ...restField}) => (
                                    <Form.Item key={key} shouldUpdate noStyle>
                                        {() => {
                                            const cmdType = form.getFieldValue(['actions', name, 'cmdType']) || 'generate';
                                            const opt = commandOption(cmdType);
                                            return (
                                                <Card size="small" style={{marginBottom: 8}} bodyStyle={{padding: 10}}>
                                                    <Space wrap align="start">
                                                        <Form.Item {...restField} name={[name, 'cmdType']}
                                                                   style={{marginBottom: 0, width: 190}}
                                                                   rules={[{required: true}]}>
                                                            <Select options={TMI_AUTOMATION_COMMANDS.map((c) => ({
                                                                value: c.value,
                                                                label: t(c.labelKey),
                                                            }))}/>
                                                        </Form.Item>
                                                        {opt.needsPrefab && opt.prefabKind === 'season' ? (
                                                            <Form.Item {...restField} name={[name, 'prefab']}
                                                                       style={{marginBottom: 0, width: 160}}
                                                                       rules={[{required: true, message: t('tmi.automation.prefabRequired')}]}>
                                                                <Select options={SEASON_OPTIONS.map((s) => ({
                                                                    value: s.value,
                                                                    label: t(s.labelKey),
                                                                }))}/>
                                                            </Form.Item>
                                                        ) : null}
                                                        {opt.needsPrefab && opt.prefabKind !== 'season' ? (
                                                            <Form.Item {...restField} name={[name, 'prefab']}
                                                                       style={{marginBottom: 0}}
                                                                       rules={[{required: true, message: t('tmi.automation.prefabRequired')}]}>
                                                                <PrefabAutoComplete cluster={cluster}
                                                                                    placeholder={t('tmi.automation.prefabPlaceholder')}/>
                                                            </Form.Item>
                                                        ) : null}
                                                        {opt.needsNum ? (
                                                            <Form.Item {...restField} name={[name, 'num']}
                                                                       style={{marginBottom: 0, width: 110}}>
                                                                <InputNumber min={1} max={9999}
                                                                             placeholder={t('tmi.automation.num')}
                                                                             style={{width: '100%'}}/>
                                                            </Form.Item>
                                                        ) : null}
                                                        {opt.needsMessage ? (
                                                            <Form.Item {...restField} name={[name, 'message']}
                                                                       style={{marginBottom: 0, width: 280}}
                                                                       rules={[{required: true, message: t('tmi.cmd.announceRequired')}]}>
                                                                <Input placeholder={t('tmi.cmd.announcePlaceholder')}/>
                                                            </Form.Item>
                                                        ) : null}
                                                        {opt.needsCommand ? (
                                                            <Form.Item {...restField} name={[name, 'command']}
                                                                       style={{marginBottom: 0, width: 360}}
                                                                       rules={[{required: true, message: t('tmi.cmd.rawRequired')}]}>
                                                                <Input placeholder={t('tmi.cmd.rawPlaceholder')}/>
                                                            </Form.Item>
                                                        ) : null}
                                                        <Form.Item {...restField} name={[name, 'delayMs']}
                                                                   style={{marginBottom: 0, width: 130}}>
                                                            <InputNumber min={0} max={60000} placeholder="delay ms"
                                                                         style={{width: '100%'}}
                                                                         addonAfter="ms"/>
                                                        </Form.Item>
                                                        <Button type="text" danger icon={<DeleteOutlined/>}
                                                                onClick={() => remove(name)}/>
                                                    </Space>
                                                </Card>
                                            );
                                        }}
                                    </Form.Item>
                                ))}
                                <Button type="dashed" block icon={<PlusOutlined/>}
                                        onClick={() => add({cmdType: 'generate', prefab: '', num: 1, delayMs: 0})}>
                                    {t('tmi.automation.addAction')}
                                </Button>
                            </div>
                        )}
                    </Form.List>
                </Form>
            </Modal>
        </div>
    );
}
