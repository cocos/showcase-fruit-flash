import { _decorator, Component, Node, SpriteFrame, SpriteComponent, AnimationComponent, Prefab, ColliderComponent, find, UITransform, view } from 'cc';
import { Util } from './../../framework/util';
import { UIManager } from './../../framework/uiManager';
import { PoolManager } from './../../framework/poolManager';
import { ClientEvent } from './../../framework/clientEvent';
import { AudioManager } from '../../framework/audioManager';
import { constant } from '../../framework/constant';
import { NumScroll } from './numScroll';
import * as i18n from '../../../../extensions/i18n/assets/LanguageData'

const { ccclass, property } = _decorator;

@ccclass('Settlement')
export class Settlement extends Component {
    @property(AnimationComponent)
    public aniScore: AnimationComponent = null!;//分数动画

    @property(Node)
    public ndScore: Node = null!;//分数节点

    @property(Node)
    public ndNumParent: Node = null!;//文字父节点

    @property(Prefab)
    public pfNumScroll: Prefab = null!;//文字滚动预制体

    @property(Node)
    public ndBtnEndLess: Node = null!;//无限模式UI节点

    @property(Node)
    public ndBtnLimitTime: Node = null!;//限时模式UI节点

    @property(Node)
    public ndTitle: Node = null!;//标题节点

    @property(Prefab)
    public pfEndless: Prefab = null!;//无限模式预制体

    @property(Prefab)
    public pfLimitTime: Prefab = null!;//限时模式预制体

    @property(SpriteFrame)
    public sfCloseAudio: SpriteFrame = null!;//关闭音效图标

    @property(SpriteFrame)
    public sfOpenAudio: SpriteFrame = null!;//开启音效图标

    @property(SpriteComponent)
    public spIcon: SpriteComponent = null!;//图标组件

    @property(AnimationComponent)
    public aniChoose: AnimationComponent = null!;//界面动画

    @property(AnimationComponent)
    public aniEndless: AnimationComponent = null!;//无限模式按钮动画

    @property(AnimationComponent)
    public aniLimitTime: AnimationComponent = null!;//限时模式按钮动画

    @property(AnimationComponent)
    public aniSwitch: AnimationComponent = null!;//音效按钮动画

    @property(UITransform)
    public bgUitra: UITransform = null!;//背景图片

    private _ndEndless: Node = null!;//无限模式按钮节点
    private _ndLimitTime: Node = null!;//限时模式按钮节点
    private _colliderLimitTime: ColliderComponent = null!;
    private _endlessCollider: ColliderComponent = null!;
    private _scrollOverTimes: number = 0;//需要滚动几次，每个位置的数字一次，比如分数为123，则累计滚动3次
    private _score: number = 0;//分数
    private _isCollider: boolean = false;//是否点击到了一个碰撞器，防止多次点击
    private _isMusicOpen: boolean = false;//音效是否开启

    onEnable () {
        ClientEvent.on(constant.EVENT_NAME.REFRESH_AUDIO_STATE, this._refreshAudioState, this);
    }

    onDisable () {
        ClientEvent.off(constant.EVENT_NAME.REFRESH_AUDIO_STATE, this._refreshAudioState, this);
    }

    start () {
        this.bgUitra.width = view.getVisibleSize().width;
    }

    /**
     * 展示界面
     * @param score 
     */
    public show (score: number) {
        i18n.updateSceneRenderers();

        this._score = score;

        this.aniScore.stop();

        AudioManager.instance.stopAll();
        AudioManager.instance.playSound(constant.AUDIO_SOUND.SETTLEMENT);
        AudioManager.instance.playSound(constant.AUDIO_SOUND.SETTLEMENT_SCORE, true);

        this.aniSwitch.play();
        this.ndBtnEndLess.active = false;
        this.ndBtnLimitTime.active = false;
        this.ndTitle.active = false;

        this.ndScore.setScale(1.5, 1.5, 1.5)
        this.ndScore.setPosition(0, 0, 0);

        this._showScroll();

        this._isMusicOpen = AudioManager.instance.getAudioSetting(true);
        this.spIcon.spriteFrame = this._isMusicOpen ? this.sfOpenAudio : this.sfCloseAudio;
    }

    /**
     * 注销点击事件，回收节点
     */
    private _clearFightManagerNode () {
        this._ndEndless.off('onTrigger', this._onTrigger, this);
        this._ndLimitTime.off('onTrigger', this._onTrigger, this);
        PoolManager.instance.putNode(this._ndEndless);
        PoolManager.instance.putNode(this._ndLimitTime);
    }

    /**
     * 点击无限模式按钮
     */
    public onBtnEndlessClick () {
        this._clearFightManagerNode();
        ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GAME_START, constant.GAME_MODE.ENDLESS);
        UIManager.instance.hideDialog('settlement/settlement');
        AudioManager.instance.playSound(constant.AUDIO_SOUND.BTN, false);
    }

    /**
     * 点击限时模式按钮
     */
    public onBtnLimitTimeClick () {
        this._clearFightManagerNode();
        ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GAME_START, constant.GAME_MODE.LIMIT_TIME);
        UIManager.instance.hideDialog('settlement/settlement');
        AudioManager.instance.playSound(constant.AUDIO_SOUND.BTN, false);
    }

    private _showScroll () {
        this._scrollOverTimes = 0;

        this.ndNumParent.children.forEach((item) => { item && (item.active = false) });

        let arrNum = Util.numToArray(this._score).reverse();

        for (let i = 0; i < arrNum.length; i++) {
            let ndNumScroll: Node;

            if (i >= this.ndNumParent.children.length) {
                ndNumScroll = PoolManager.instance.getNode(this.pfNumScroll, this.ndNumParent);
            } else {
                ndNumScroll = this.ndNumParent.children[i];
            }

            ndNumScroll.active = true;
            let scriptNumScroll = ndNumScroll.getComponent(NumScroll);
            let targetNum = arrNum[i];

            scriptNumScroll?.startScroll(targetNum, i, () => {
                this._checkScrollOver();
            });
        }
    }

    /**
     * 检查各个位子上的数字是否滚动完毕（比如分数为234，效果是三个位置上的数字都滚动，然后从个位往上一个个停止滚动）
     */
    private _checkScrollOver () {
        this._scrollOverTimes += 1;
        if (this._scrollOverTimes >= String(this._score).length) {
            this.aniScore.play();

            this.aniScore.once(AnimationComponent.EventType.FINISHED, () => {
                //加载两个可点击的节点           
                this._ndEndless = PoolManager.instance.getNode(this.pfEndless, <Node>find('fightManager'));
                this._ndLimitTime = PoolManager.instance.getNode(this.pfLimitTime, <Node>find('fightManager'));
                this._ndEndless.setWorldPosition(-0.7, -0.65, -0.7);
                this._ndLimitTime.setWorldPosition(0.7, -0.65, -0.7);
                this._ndEndless.on('onTrigger', this._onTrigger, this);
                this._ndLimitTime.on('onTrigger', this._onTrigger, this);
                this._endlessCollider = <ColliderComponent>this._ndEndless.getComponent(ColliderComponent);
                this._colliderLimitTime = <ColliderComponent>this._ndLimitTime.getComponent(ColliderComponent);
                this._colliderLimitTime.enabled = true;
                this._endlessCollider.enabled = true;
                this._isCollider = false;

                //播放动画
                let aniChooseState = this.aniChoose.getState("chooseSettlementIn");
                aniChooseState.time = 0;
                aniChooseState.sample();
                aniChooseState.stop();

                this.aniChoose.play("chooseSettlementIn");
                this.aniEndless.play("chooseBtn07Idle");
                this.aniLimitTime.play("chooseBtn08Idle");
                this.ndBtnEndLess.active = true;
                this.ndBtnLimitTime.active = true;
                this.ndTitle.getComponentInChildren(AnimationComponent)?.play();
                this.ndTitle.active = true;
                AudioManager.instance.stopSingleSound(constant.AUDIO_SOUND.SETTLEMENT_SCORE);
            })
        }
    }

    /**
     * 节点被点击到后触发
     * @param node 
     * @returns 
     */
    private _onTrigger (node: Node) {
        if (this._isCollider) return;
        this._isCollider = true;

        let collider: ColliderComponent = this._endlessCollider;
        let aniName: string = 'chooseBtn07Click';
        let ani: AnimationComponent = this.aniEndless;
        let fun: Function = this.onBtnEndlessClick.bind(this);

        if (node.name === this._ndLimitTime.name) {
            aniName = 'chooseBtn08Click';
            ani = this.aniLimitTime;
            fun = this.onBtnLimitTimeClick.bind(this);
            collider = this._colliderLimitTime;
        }

        if (!collider.enabled) return;
        this._colliderLimitTime.enabled = false;
        this._endlessCollider.enabled = false;

        ani.play(aniName);
        this.aniSwitch.play('btnAnimationOut');
        this.ndTitle.getComponentInChildren(AnimationComponent)?.play('settlementNewWinOut');
        this.aniChoose.play('chooseSettlementOut');
        this.aniChoose.once(AnimationComponent.EventType.FINISHED, () => {
            fun();
        });
    }

    /**
     * 点击音效按钮
     * @returns 
     */
    public onSwitchBtnClick () {
        AudioManager.instance.playSound(constant.AUDIO_SOUND.BTN, false);
        this.aniSwitch.play('btnAnimationClick');
        this._isMusicOpen = !this._isMusicOpen;

        // if (window.jsb) {
        //     jsb.reflection.callStaticMethod('com/cocos/game/AppActivity', 'setSwitchState', '(Z)V', false);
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
     * 更新音效状态
     */
    private _refreshAudioState () {
        this._isMusicOpen = AudioManager.instance.getAudioSetting(true);
        this.spIcon.spriteFrame = this._isMusicOpen ? this.sfOpenAudio : this.sfCloseAudio;
    }
}
