import { _decorator, Component, Prefab, find, Node, AnimationComponent, ColliderComponent, SpriteFrame, SpriteComponent, Label, Color } from 'cc';
import { AudioManager } from '../../framework/audioManager';
import { ClientEvent } from '../../framework/clientEvent';
import { constant } from '../../framework/constant';
import { PoolManager } from '../../framework/poolManager';
import { UIManager } from '../../framework/uiManager';
import * as i18n from '../../../../extensions/i18n/assets/LanguageData'
const LANGUAGE_LABEL_COLOR = {
    NONE: new Color(255, 255, 255),
    CHOOSE: new Color(0, 0, 0),
}
const { ccclass, property } = _decorator;
//选择界面脚本
@ccclass('Choose')
export class Choose extends Component {
    @property(Prefab)
    public pfEndless: Prefab = null!;//无尽模式预制体

    @property(Prefab)
    public pfLimitTime: Prefab = null!;//限时模式预制体

    @property(SpriteFrame)
    public sfCloseAudio: SpriteFrame = null!;//开启音效图标

    @property(SpriteFrame)
    public sfOpenAudio: SpriteFrame = null!;//关闭音效图标

    @property(SpriteComponent)
    public spIcon: SpriteComponent = null!;//音效按钮组件

    @property(AnimationComponent)
    public aniChoose: AnimationComponent = null!;//界面UI往下降落动画

    @property(AnimationComponent)
    public aniEndless: AnimationComponent = null!;//无尽模式节点的动画

    @property(AnimationComponent)
    public aniLimitTime: AnimationComponent = null!;//限时模式节点的动画

    @property(AnimationComponent)
    public aniSwitch: AnimationComponent = null!;//音效按钮动画
    @property(Node)
    dotNode: Node = null!;

    @property(Label)
    public languageZhLabel: Label = null!;

    @property(Label)
    public languageEnLabel: Label = null!;

    private _ndEndless: Node = null!;//无尽模式节点
    private _ndLimitTime: Node = null!;//限时模式节点
    private _colliderEndless: ColliderComponent = null!;//无尽模式节点的碰撞器
    private _colliderLimitTime: ColliderComponent = null!;//限时模式节点的碰撞器
    private _isMusicOpen: boolean = false;//音效是否开启

    onEnable () {
        ClientEvent.on(constant.EVENT_NAME.REFRESH_AUDIO_STATE, this._refreshAudioState, this);
    }

    onDisable () {
        ClientEvent.off(constant.EVENT_NAME.REFRESH_AUDIO_STATE, this._refreshAudioState, this);
    }

    private _initLanguage () {
        let ndDotPos = this.dotNode.position;
        if (i18n._language === constant.I18_LANGUAGE.ENGLISH) {
            this.dotNode.setPosition(27, ndDotPos.y, ndDotPos.z);

            this.languageZhLabel.color = LANGUAGE_LABEL_COLOR.NONE;
            this.languageEnLabel.color = LANGUAGE_LABEL_COLOR.CHOOSE;
        } else {
            this.dotNode.setPosition(-27, ndDotPos.y, ndDotPos.z);

            this.languageZhLabel.color = LANGUAGE_LABEL_COLOR.CHOOSE;
            this.languageEnLabel.color = LANGUAGE_LABEL_COLOR.NONE;
        }
    }

    public changeLanguage () {
        let ndDotPos = this.dotNode.position;
        let nowLanguage;
        if (i18n._language === constant.I18_LANGUAGE.CHINESE) {
            nowLanguage = constant.I18_LANGUAGE.ENGLISH;

            this.dotNode.setPosition(27, ndDotPos.y, ndDotPos.z);

            this.languageZhLabel.color = LANGUAGE_LABEL_COLOR.NONE;
            this.languageEnLabel.color = LANGUAGE_LABEL_COLOR.CHOOSE;
        } else {
            nowLanguage = constant.I18_LANGUAGE.CHINESE;

            this.dotNode.setPosition(-27, ndDotPos.y, ndDotPos.z);

            this.languageZhLabel.color = LANGUAGE_LABEL_COLOR.CHOOSE;
            this.languageEnLabel.color = LANGUAGE_LABEL_COLOR.NONE;
        }

        i18n.init(nowLanguage);
        i18n.updateSceneRenderers();
    }

    /**
     * 展示界面
     */
    public show () {
        this._initLanguage();
        i18n.updateSceneRenderers();

        this.aniChoose.play();
        this.aniChoose.once(AnimationComponent.EventType.FINISHED, () => {
            //加载无限模式和限时模式两个按钮的碰撞器
            this._ndEndless = PoolManager.instance.getNode(this.pfEndless, <Node>find('fightManager'));
            this._ndLimitTime = PoolManager.instance.getNode(this.pfLimitTime, <Node>find('fightManager'));
            this._ndEndless.setWorldPosition(-0.65, 0.1, 0);
            this._ndLimitTime.setWorldPosition(0.65, 0.1, 0);
            this._ndEndless.on('onTrigger', this._onTrigger, this);
            this._ndLimitTime.on('onTrigger', this._onTrigger, this);
            this._colliderEndless = <ColliderComponent>this._ndEndless.getComponent(ColliderComponent);
            this._colliderLimitTime = <ColliderComponent>this._ndLimitTime.getComponent(ColliderComponent);
            this._colliderLimitTime.enabled = true;
            this._colliderEndless.enabled = true;
        })

        this.aniLimitTime.play();
        this.aniEndless.play();
        this.aniSwitch.play();

        AudioManager.instance.stopAll();
        AudioManager.instance.playMusic(constant.AUDIO_SOUND.MAIN_PANEL_BGM, true);

        this._isMusicOpen = AudioManager.instance.getAudioSetting(true);
        this.spIcon.spriteFrame = this._isMusicOpen ? this.sfOpenAudio : this.sfCloseAudio;
    }

    /**
     * 点击无尽模式按钮
     */
    public onBtnEndlessClick () {
        this._hideDialog(() => {
            UIManager.instance.hideDialog('choose/choose');
            ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GAME_START, constant.GAME_MODE.ENDLESS);
        });

        AudioManager.instance.playSound(constant.AUDIO_SOUND.BTN, false);
    }

    /**
     * 点击限时模式按钮
     */
    public onBtnLimitTimeClick () {
        this._hideDialog(() => {
            UIManager.instance.hideDialog('choose/choose');
            ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GAME_START, constant.GAME_MODE.LIMIT_TIME);
        });
        AudioManager.instance.playSound(constant.AUDIO_SOUND.BTN, false);
    }

    /**
     * 关闭该界面
     * @param cb 
     */
    private _hideDialog (cb: Function) {
        this._ndEndless.off('onTrigger', this._onTrigger, this);
        this._ndLimitTime.off('onTrigger', this._onTrigger, this);

        PoolManager.instance.putNode(this._ndEndless);
        PoolManager.instance.putNode(this._ndLimitTime);

        this.aniChoose.play('chooseNewOut');

        this.aniChoose.once(AnimationComponent.EventType.FINISHED, () => {
            UIManager.instance.hideDialog('choose/choose');
            cb();
        })
    }

    /**
     * 按钮被点击时触发
     * @param node 
     * @returns 
     */
    private _onTrigger (node: Node) {
        let collider: ColliderComponent = this._colliderEndless;
        let aniName: string = 'chooseBtn07Click';
        let aniCom: AnimationComponent = this.aniEndless;

        let fun: Function = this.onBtnEndlessClick.bind(this);

        if (node.name === this._ndLimitTime.name) {
            aniName = 'chooseBtn08Click';
            aniCom = this.aniLimitTime;
            fun = this.onBtnLimitTimeClick.bind(this);
            collider = this._colliderLimitTime;
        }

        if (!collider.enabled) return;

        this._colliderLimitTime.enabled = false;
        this._colliderEndless.enabled = false;

        aniCom.play(aniName);
        aniCom.once(AnimationComponent.EventType.FINISHED, () => {
            this.aniSwitch.play('btnAnimationOut');
        })

        fun();
    }

    /**
     * 点击音效按钮
     * @returns 
     */
    public onSwitchBtnClick () {
        this.aniSwitch.play('btnAnimationClick');
        AudioManager.instance.playSound(constant.AUDIO_SOUND.BTN, false);

        this._isMusicOpen = !this._isMusicOpen;
        // if (window.jsb) {
        //     jsb.reflection.callStaticMethod('com/cocos/game/AppActivity', 'setSwitchState', '(Z)V', this._isMusicOpen);
        // }
        if (this._isMusicOpen) {
            this.spIcon.spriteFrame = this.sfOpenAudio;
            // if (window.jsb) {
            //     jsb.reflection.callStaticMethod('com/cocos/game/AppActivity', 'play', '()V');
            //     return;
            // }
            AudioManager.instance.openMusic();
            AudioManager.instance.openSound();
        } else {
            AudioManager.instance.closeMusic();
            AudioManager.instance.closeSound();
            this.spIcon.spriteFrame = this.sfCloseAudio;
        }
    }

    /**
     * 刷新按钮状态
     */
    private _refreshAudioState () {
        this._isMusicOpen = AudioManager.instance.getAudioSetting(true);
        this.spIcon.spriteFrame = this._isMusicOpen ? this.sfOpenAudio : this.sfCloseAudio;
    }

    // update (deltaTime: number) {
    //     // Your update function goes here.
    // }
}
