import React, {useEffect, useState} from "react";
import {useTranslation} from "react-i18next";

import {Button, Input, Select, Space, message, Spin, Divider, Tag} from 'antd';
import {sendCommandApi} from "../../../api/level.jsx";
import {useLevelsStore} from "../../../store/useLevelsStore.tsx";
import {ProCard} from "@ant-design/pro-components";
import OtherIOrder from "../../TooManyItemsPlus/OtherIOrder.tsx";


const {TextArea} = Input;

function quoteLuaString(s) {
    let out = '"'
    for (const ch of s) {
        const code = ch.codePointAt(0)
        if (ch === '\\') out += '\\\\'
        else if (ch === '"') out += '\\"'
        else if (ch === '\n') out += '\\n'
        else if (ch === '\r') out += '\\r'
        else if (ch === '\t') out += '\\t'
        else if (code < 0x20) out += '\\' + String(code).padStart(3, '0')
        else out += ch
    }
    out += '"'
    return out
}

export default () => {
    const {t} = useTranslation()
    const levels = useLevelsStore((state) => state.levels)

    useEffect(() => {
        const historyJson = localStorage.getItem('history');
        let history = JSON.parse(historyJson);
        if (history === null) {
            history = []
        }
        setHistoryCommand(history)
    }, [])

    function addHistory(command) {
        const h = [...historyCommand]
        h.push(command)
        setHistoryCommand(h)
        localStorage.setItem("history", JSON.stringify(h))
    }

    function removeHistory(command) {
        const h = [...historyCommand]
        const j = h.filter(o => command !== o)
        setHistoryCommand(j)
        localStorage.setItem("history", JSON.stringify(j))
    }

    const [historyCommand, setHistoryCommand] = useState([])

    const [command, setCommand] = useState('');
    const [command2, setCommand2] = useState('');
    const [chatMessage, setChatMessage] = useState('');
    const [spin, setSpin] = useState(false)

    const onchange = (e) => {
        setCommand(e.target.value);
    };
    const onchange2 = (e) => {
        setCommand2(e.target.value);
    };

    const [levelName, setLevelName] = useState("")
    const levelOptions = (levels || []).map(level => ({
        value: level.key ?? level.uuid,
        label: level.levelName || level.key || level.uuid,
    }))

    useEffect(() => {
        if (levelOptions.length === 0) return
        if (!levelName || !levelOptions.some(option => option.value === levelName)) {
            setLevelName(levelOptions[0].value)
        }
    }, [levels])

    const selectedLevel = levelName || levelOptions[0]?.value || ""

    function sendInstructOrder() {
        if (command === "") {
            message.warning(t('panel.command.required'))
            return
        }
        console.log(selectedLevel, command)
        setSpin(true)
        addHistory(command)
        sendCommandApi("", selectedLevel, command)
            .then(resp => {
                if (resp.code === 200) {
                    message.success(t('panel.command.send.success'))
                } else {
                    message.error(t('panel.command.send.error'))
                }
                setSpin(false)
            })
    }

    function SentBroad() {
        if (command2 === "") {
            message.warning(t('panel.command.required'))
            return
        }
        console.log(selectedLevel, command2)
        setSpin(true)
        const cmd = `c_announce"${command2}"`
        addHistory(command2)
        sendCommandApi("", selectedLevel, cmd)
            .then(resp => {
                if (resp.code === 200) {
                    message.success(t('panel.command.send.success'))
                } else {
                    message.error(t('panel.command.send.error'))
                }
                setSpin(false)
            })
    }

    function sendPlayerChat() {
        const text = chatMessage.trim()
        if (text === "") {
            message.warning(t('panel.command.required'))
            return
        }
        if (/[\r\n]/.test(text)) {
            message.warning(t('panel.remote.chat.noNewline'))
            return
        }
        if (Array.from(text).length > 150) {
            message.warning(t('panel.remote.chat.tooLong'))
            return
        }
        setSpin(true)
        const cmd = `TheNet:Say(${quoteLuaString(text)})`
        sendCommandApi("", selectedLevel, cmd)
            .then(resp => {
                if (resp.code === 200 && resp.msg === 'success') {
                    message.success(t('panel.command.send.success'))
                    setChatMessage('')
                } else {
                    message.error(resp.msg === 'game server is not running' ? t('panel.remote.chat.notRunning') : (resp.msg || t('panel.command.send.error')))
                }
                setSpin(false)
            })
            .catch(() => {
                message.error(t('panel.command.send.error'))
                setSpin(false)
            })
    }

    const handleChange = (value) => {
        setLevelName(value)
    }

    return (
        <ProCard>

            <OtherIOrder />
            <Divider/>
            <Spin spinning={spin} tip={t('panel.command.sending')}>
                <Space size={8}>
                    <Select
                        value={selectedLevel || undefined}
                        style={{
                            width: 120,
                        }}
                        onChange={handleChange}
                        options={levelOptions}
                    />
                </Space>
                <br/><br/>
                <TextArea onChange={onchange} rows={3}/>
                <br/><br/>
                <Button type="primary" onClick={() => sendInstructOrder()}>
                    {t('panel.remote.send.command')}
                </Button>

                <Divider/>


                <Space size={8}>
                    <Select
                        value={selectedLevel || undefined}
                        style={{
                            width: 120,
                        }}
                        onChange={handleChange}
                        options={levelOptions}
                    />
                </Space>
                <br/><br/>
                <TextArea onChange={onchange2} rows={3}/>
                <br/><br/>
                <Button type="primary" onClick={() => SentBroad()}>
                    {t('panel.remote.send.message')}
                </Button>

                <Divider/>

                <Space size={8}>
                    <Select
                        value={selectedLevel || undefined}
                        style={{
                            width: 120,
                        }}
                        onChange={handleChange}
                        options={levelOptions}
                    />
                </Space>
                <br/><br/>
                <Input
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    placeholder={t('panel.remote.chat.placeholder')}
                    maxLength={150}
                    showCount
                    onPressEnter={() => sendPlayerChat()}
                />
                <div style={{marginTop: 6, color: 'rgba(0, 0, 0, 0.45)', fontSize: 12}}>
                    {t('panel.remote.chat.hint')}
                </div>
                <br/>
                <Button type="primary" onClick={() => sendPlayerChat()}>
                    {t('panel.remote.chat.send')}
                </Button>
            </Spin>
            <br/>
            <div>
                {t('panel.remote.send.history')}:
                {historyCommand.map(c => (
                    <Tag key={c} closeIcon onClose={() => removeHistory(c)}>{c}</Tag>
                ))}
            </div>

        </ProCard>
    );
}