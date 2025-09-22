import { _decorator, Node, AudioClip, AudioSource } from "cc";
import { StorageManager } from "./storageManager";
import { resourceUtil } from "./resourceUtil";
import { Lodash } from './lodash';
const { ccclass, property } = _decorator;
//音乐管理脚本
interface AudioData {
    source: AudioSource;
    isMusic: boolean;
}

interface AudioDataMap {
    [name: string]: AudioData[];
}

@ccclass("AudioManager")
export class AudioManager  {
    private _persistRootNode: Node = null!;
    private _audioSources: AudioSource[] = [];
    static _instance: AudioManager;
    dictWeaponSoundIndex: any = {};

    static get instance () {
        if (this._instance) {
            return this._instance;
        }

        this._instance = new AudioManager();
        return this._instance;
    }

    musicVolume: number = 0.8;
    soundVolume: number = 1;
    audios: AudioDataMap | any = {};
    arrSound: AudioData[] = [];

    init (persistRootNode: Node) {
        this._persistRootNode = persistRootNode;
        // this.musicVolume = this.getAudioSetting(true) ? 0.8: 0;
        // this.soundVolume = this.getAudioSetting(false) ? 1 : 0;
        let musicState = this.getAudioSetting(true);
        let soundState = this.getAudioSetting(false);
        let isPlayAudio = true;
        // if (window.jsb) {
        //     //获取安卓是否可以播放音乐，例如打电话时候音乐关闭
        //     isPlayAudio = jsb.reflection.callStaticMethod('com/cocos/game/AppActivity', 'isPlayAudio', '()Z');
        //     jsb.reflection.callStaticMethod('com/cocos/game/AppActivity', 'setSwitchState', '(Z)V', musicState);
        // }
        
        this.musicVolume = isPlayAudio && musicState ? 0.8: 0;
        this.soundVolume = isPlayAudio && soundState ? 1 : 0;
    }

    private _getAudioSource (clip: AudioClip) {
        let result: AudioSource | undefined;
        for (let i = 0; i < this._audioSources.length; ++i) {
            let audioSource = this._audioSources[i];
            if (!audioSource.playing) {
                result = audioSource;
                break;
            }
        }
        if (!result) {
            result = this._persistRootNode.addComponent(AudioSource);
            this._audioSources.push(result);
        }
        result.node.off(AudioSource.EventType.ENDED);
        result.clip = clip;
        result.currentTime = 0;
        return result;
    }

    getAudioSetting (isMusic: boolean) {
        let state;
        if (isMusic) {
            state = StorageManager.instance.getGlobalData('music');
        } else {
            state = StorageManager.instance.getGlobalData('sound');
        }

        // console.log('Config for [' + (isMusic ? 'Music' : 'Sound') + '] is ' + state);

        return !state || state === 'true' ? true : false;
    }

    /**
     * 播放音乐
     * @param {String} name 音乐名称可通过constants.AUDIO_MUSIC 获取
     * @param {Boolean} loop 是否循环播放
     */
    playMusic (name:string, loop: boolean) {
        let path = 'audio/music/' + name;
        //微信特殊处理，除一开场的音乐，其余的放在子包里头
        // if (name !== 'click') {
        //     path =  path; //微信特殊处理，除一开场的音乐，其余的放在子包里头
        // }

         
        resourceUtil.loadRes(path, AudioClip, (err: any, clip: any)=> {
            let source = this._getAudioSource(clip);
            let tmp: AudioData = {
                source,
                isMusic: true,
            };
            if (typeof this.audios[name] === 'undefined') this.audios[name] = [];
            this.audios[name].push(tmp);
            source.volume = this.musicVolume;
            source.loop = loop;
            source.play();
        });
    }

    /**
     * 播放音效
     * @param {String} name 音效名称可通过constants.AUDIO_SOUND 获取
     * @param {Boolean} loop 是否循环播放
     */
    playSound (name:string, loop:boolean = false) {
        if (!this.soundVolume) {
            return;
        }

        //音效一般是多个的，不会只有一个
        let path = 'audio/sound/';
        // if (name !== 'click') {
        //     path = path; //微信特殊处理，除一开场的音乐，其余的放在子包里头
        // }

        resourceUtil.loadRes(path + name, AudioClip, (err: any, clip: any)=> {
            let source = this._getAudioSource(clip);
            let tmp: AudioData = {
                source,
                isMusic: false,
            };
            this.arrSound.push(tmp);

            if (loop) {
                if (typeof this.audios[name] === 'undefined') this.audios[name] = [];
                this.audios[name].push(tmp);
            }

            source.volume = this.soundVolume;
            source.loop = loop;
            source.play();

            source.node.on(AudioSource.EventType.ENDED, () => {
                Lodash.remove(this.arrSound, (obj: AudioData)=>{
                    return obj.source === tmp.source;
                });
            });
        });
    }

    stop (name: string) {
        if (this.audios.hasOwnProperty(name)) {
            let audios: AudioData[] = this.audios[name];
            let audio: AudioData | undefined = audios.pop();
            if (audio) audio.source.stop();
        }
    }

    stopAll () {
        for (const i in this.audios) {
            if (this.audios.hasOwnProperty(i)) {
                let audios: AudioData[] = this.audios[i];
                audios.forEach((value: AudioData) => {
                    value.source.stop();
                });
                this.audios[i] = [];
            }
        }
    }

    setMusic (flag: number) {
        this.musicVolume = flag;
        for (let item in this.audios) {
            if (this.audios.hasOwnProperty(item) && this.audios[item].isMusic) {
                // this.changeState(item, flag);
                let audios: AudioData[] = this.audios[item];
                audios.forEach((value: AudioData) => {
                    value.source.volume = this.musicVolume;
                });
            }
        }
    }

    //看广告时先将音乐暂停
    pauseAll () {
        console.log("pause all music!!!");

        for (let item in this.audios) {
            if (this.audios.hasOwnProperty(item)) {
                let audios: AudioData[] = this.audios[item];
                audios.forEach((value: AudioData) => {
                    value.source.pause();
                });
            }
        }
    }

    resumeAll () {
        for (let item in this.audios) {
            if (this.audios.hasOwnProperty(item)) {
                let audios: AudioData[] = this.audios[item];
                audios.forEach((value: AudioData) => {
                    value.source.play();
                });
            }
        }
    }

    openMusic () {
        this.setMusic(0.8);
        StorageManager.instance.setGlobalData('music', 'true');
    }

    closeMusic () {
        this.setMusic(0);
        StorageManager.instance.setGlobalData('music', 'false');
    }

    openSound () {
        this.setSound(1);
        StorageManager.instance.setGlobalData('sound', 'true');
    }

    closeSound () {
        this.setSound(0);
        StorageManager.instance.setGlobalData('sound', 'false');
    }

    setSound (flag: number) {
        this.soundVolume = flag;
        for (let item in this.audios) {
            if (this.audios.hasOwnProperty(item) && !this.audios[item].isMusic) {
                // this.changeState(item, flag);
                let audios: AudioData[] = this.audios[item];
                audios.forEach((value: AudioData) => {
                    value.source.volume = this.soundVolume;
                });
            }
        }

        for (let idx = 0; idx < this.arrSound.length; idx++) {
            let audio = this.arrSound[idx];
            audio.source.volume = this.soundVolume;
        }
    }

    stopSingleSound (name: string) {
        if (this.audios.hasOwnProperty(name) && !this.audios[name].isMusic) {
            let audios: AudioData[] = this.audios[name];
            let audio: AudioData | undefined = audios.pop();
            if (audio) audio.source.stop();
        }
    }

    resumeSingleSound (name: string) {
        if (this.audios.hasOwnProperty(name) && !this.audios[name].isMusic) {
            let audios: AudioData[] = this.audios[name];
            audios.forEach((value: AudioData) => {
                value.source.play();
            });
        }
    }

    pauseSingleSound (name: string) {
        if (this.audios.hasOwnProperty(name) && !this.audios[name].isMusic) {
            let audios: AudioData[] = this.audios[name];
            audios.forEach((value: AudioData) => {
                value.source.pause();
            });
        }
    }
}
  