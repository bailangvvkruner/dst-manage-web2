import React, {useEffect, useState} from "react";
import {Alert, Button, Form, InputNumber, message, Skeleton, Space, Spin, Switch, Typography} from "antd";
import {useParams} from "react-router-dom";
import {useTranslation} from "react-i18next";

import {autoCheck2Api, saveAutoCheck2Api} from "../../../api/autoCheckApi.jsx";

function formatTime(value) {
    if (!value) return '—'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return '—'
    return date.toLocaleString()
}

function formatIdleDuration(value, t) {
    if (!value) return '—'
    const diff = Date.now() - new Date(value).getTime()
    if (Number.isNaN(diff) || diff < 0) return '—'
    const hours = Math.floor(diff / 3600000)
    return t('setting.autoIdleReset.idleForValue', {days: Math.floor(hours / 24), hours: hours % 24})
}

function getNextResetTime(task) {
    if (!task || !task.lastJoinAt) return null
    const last = new Date(task.lastJoinAt)
    if (Number.isNaN(last.getTime())) return null
    const days = Number(task.idleDays) > 0 ? Number(task.idleDays) : 7
    return new Date(last.getTime() + days * 86400000)
}

export default () => {
    const {t} = useTranslation()
    const {cluster} = useParams()
    const [form] = Form.useForm()
    const [task, setTask] = useState(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        setLoading(true)
        autoCheck2Api(cluster, "IDLE_RESET")
            .then(resp => {
                const item = (resp.code === 200 && resp.data && resp.data.length > 0)
                    ? resp.data[0]
                    : {
                        clusterName: cluster,
                        checkType: "IDLE_RESET",
                        uuid: "",
                        enable: 0,
                        idleDays: 7,
                        interval: 10,
                    }
                setTask(item)
                form.setFieldsValue(item)
                setLoading(false)
            })
            .catch(() => {
                setLoading(false)
            })
    }, [cluster])

    async function saveAutoCheck() {
        if (!task) return
        try {
            await form.validateFields()
        } catch {
            return
        }
        setSaving(true)
        const values = form.getFieldsValue()
        const data = {
            ...task,
            ...values,
            clusterName: task.clusterName || cluster,
            checkType: task.checkType || "IDLE_RESET",
            uuid: task.uuid,
            levelName: "",
        }
        saveAutoCheck2Api(cluster, data)
            .then(resp => {
                if (resp.code === 200) {
                    setTask(resp.data)
                    form.setFieldsValue(resp.data)
                    message.success(t('backup.save.ok'))
                } else {
                    message.error(t('backup.save.error'))
                    message.warning(resp.msg)
                }
                setSaving(false)
            })
            .catch(() => {
                message.error(t('backup.save.error'))
                setSaving(false)
            })
    }

    return (
        <Skeleton loading={loading} active>
            <Alert
                type="info"
                showIcon
                style={{marginBottom: 16}}
                message={t('setting.autoIdleReset.tip')}
            />
            <Spin spinning={saving}>
                <Form
                    form={form}
                    labelCol={{span: 4}}
                    initialValues={{
                        enable: false,
                        idleDays: 7,
                        interval: 10,
                    }}
                >
                    <Form.Item
                        label={t('setting.autoIdleReset.enable')}
                        name="enable"
                        valuePropName="checked"
                    >
                        <Switch
                            checkedChildren={t('switch.open')}
                            unCheckedChildren={t('switch.close')}
                        />
                    </Form.Item>
                    <Form.Item
                        label={t('setting.autoIdleReset.idleDays')}
                        name="idleDays"
                        rules={[{required: true, message: t('setting.autoIdleReset.idleDays.required')}]}
                        tooltip={t('setting.autoIdleReset.idleDays.tooltip')}
                    >
                        <InputNumber
                            min={1}
                            max={3650}
                            precision={0}
                            addonAfter={t('setting.autoIdleReset.idleDays.unit')}
                            style={{width: 160}}
                        />
                    </Form.Item>
                    <Form.Item
                        label={t('setting.autoIdleReset.interval')}
                        name="interval"
                        rules={[{required: true, message: t('setting.autoIdleReset.interval.required')}]}
                    >
                        <InputNumber
                            min={1}
                            max={1440}
                            precision={0}
                            addonAfter={t('backup.snapshotBackup.interval.minute')}
                            style={{width: 160}}
                        />
                    </Form.Item>
                    <Form.Item label={t('setting.autoIdleReset.lastJoinAt')}>
                        <Typography.Text>{formatTime(task?.lastJoinAt)}</Typography.Text>
                    </Form.Item>
                    <Form.Item label={t('setting.autoIdleReset.idleFor')}>
                        <Typography.Text>{formatIdleDuration(task?.lastJoinAt, t)}</Typography.Text>
                    </Form.Item>
                    <Form.Item label={t('setting.autoIdleReset.nextResetAt')}>
                        <Typography.Text>{formatTime(getNextResetTime(task))}</Typography.Text>
                    </Form.Item>
                    <Form.Item label={t('setting.autoIdleReset.lastResetAt')}>
                        <Typography.Text>{formatTime(task?.lastResetAt)}</Typography.Text>
                    </Form.Item>
                    <Form.Item label={t('panel.action')}>
                        <Space>
                            <Button type="primary" onClick={() => saveAutoCheck()}>
                                {t('backup.save')}
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Spin>
        </Skeleton>
    )
}
