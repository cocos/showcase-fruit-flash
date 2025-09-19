import { PoolManager } from './../../framework/poolManager';
import { Util } from './../../framework/util';
import { AudioManager } from './../../framework/audioManager';
import { constant } from './../../framework/constant';
import { EffectManager } from './../../fight/effectManager';
import { _decorator, Component, Node, SpriteFrame, LabelComponent, SpriteComponent, Vec3, Prefab, view, UITransform, find, AnimationComponent, UIOpacityComponent, ParticleSystemComponent, profiler } from 'cc';
import { FightManager } from '../../fight/fightManager';
import { resourceUtil } from '../../framework/resourceUtil';
import { ClientEvent } from '../../framework/clientEvent';
import { UIManager } from '../../framework/uiManager';
import * as i18n from '../../../../extensions/i18n/assets/LanguageData'

const { ccclass, property } = _decorator;
//战斗界面脚本
@ccclass('FightUI')
export class FightUI extends Component {
    @property(SpriteFrame)
    public sfHeartActive: SpriteFrame = null!;//红色爱心

    @property(SpriteFrame)
    public sfHeartDisable: SpriteFrame = null!;//灰色爱心

    @property(Node)
    public ndTimer: Node = null!;//时钟节点

    @property(Node)
    public ndHeart: Node = null!;//爱心列表节点

    @property(LabelComponent)
    public lbScore: LabelComponent = null!;//分数文本组件

    @property(LabelComponent)
    public lbTime: LabelComponent = null!;//定时器文本

    @property(Prefab)
    public pfHeartBreak: Prefab = null!;//爱心破碎预制体

    @property(SpriteComponent)
    public spCountdown: SpriteComponent = null!;//倒计时精灵组件

    @property([SpriteFrame])
    public sfCountdown: SpriteFrame[] = [];//倒计时321图片数组

    @property(Node)
    public ndBtnPause: Node = null!;//暂停按钮

    private _gameScore: number = 0;//游戏分数
    private _raiseTime: number = 0;//累计时间
    private _updateInterval: number = 1;//更新的间隔为1秒
    private _gameTime: number = 0;//游戏进行到第几秒
    private _gameMode: number = constant.GAME_MODE.ENDLESS;//游戏模式
    private _isGameStart: boolean = false;//游戏是否开始
    private _isGamePause: boolean = false;//游戏是否暂停
    private _isGameStop: boolean = false;//游戏是否暂停
    private _isGameEnd: boolean = false;//游戏是否结束
    private _heartNum: number = 5;//爱心数量   
    private _scriptFightManager: FightManager = null!;//脚本
    private _durianEnterTime: number = 0;//榴莲在第几秒飞入屏幕
    private _arrNdHeartBreak: Node[] = [];//破碎爱心节点数组
    private _debugClickTimes: number = 0;//点击调试次数
    private _debugTimer: any = null!;//调试定时器

    start () {
        // Your initialization goes here.
    }

    onEnable () {
        ClientEvent.on(constant.EVENT_NAME.ON_SETTLEMENT_SHOW, this._onSettlementShow, this);
        ClientEvent.on(constant.EVENT_NAME.ON_GET_SCORE, this._onGetScore, this);
        ClientEvent.on(constant.EVENT_NAME.ON_GAME_END, this._onGameEnd, this);
        ClientEvent.on(constant.EVENT_NAME.ON_GAME_RESUME, this._onGameResume, this);
        ClientEvent.on(constant.EVENT_NAME.ON_GAME_STOP, this._onGameStop, this);
    }

    onDisable () {
        //回收爱心
        while (this._arrNdHeartBreak.length) {
            let node: Node = this._arrNdHeartBreak.shift() as Node;
            PoolManager.instance.putNode(node);
        }

        ClientEvent.off(constant.EVENT_NAME.ON_SETTLEMENT_SHOW, this._onSettlementShow, this);
        ClientEvent.off(constant.EVENT_NAME.ON_GET_SCORE, this._onGetScore, this);
        ClientEvent.off(constant.EVENT_NAME.ON_GAME_END, this._onGameEnd, this);
        ClientEvent.off(constant.EVENT_NAME.ON_GAME_RESUME, this._onGameResume, this);
        ClientEvent.off(constant.EVENT_NAME.ON_GAME_STOP, this._onGameStop, this);
    }

    /**
     * 展示界面
     * @param scriptFighterManager 脚本
     * @param gameMode 游戏模式
     */
    public show (scriptFighterManager: FightManager, gameMode: number) {
        i18n.updateSceneRenderers();

        this._scriptFightManager = scriptFighterManager;
        this._isGameStart = false;
        this._isGamePause = false;
        this._isGameStop = false;
        this._durianEnterTime = constant.DURIAN_FIRST_TIME;
        this._gameMode = gameMode;
        this.ndBtnPause.active = true;

        //根据模式展示不同风格的UI
        if (gameMode == constant.GAME_MODE.ENDLESS) {
            this.ndHeart.active = true;
            let children = this.ndHeart.children;

            children.forEach(item => {
                let ndHeart = item.getChildByName('heart') as Node;
                let aniCom = ndHeart.getComponent(AnimationComponent) as AnimationComponent;
                aniCom.stop();
                let opacityCom = ndHeart.getComponent(UIOpacityComponent) as UIOpacityComponent;
                opacityCom.opacity = 255;

                let ndHeartHide = item.getChildByName('heartHide') as Node;
                ndHeartHide.active = false;
            });

            this._heartNum = 5;
            this.ndTimer.active = false;
        } else if (gameMode === constant.GAME_MODE.LIMIT_TIME) {
            this.ndHeart.active = false;
            this.ndTimer.active = true;
        }

        this._gameScore = 0;

        //设置-3是为了依次展示321倒计时
        this._gameTime = -3;

        let ndParent = this.spCountdown.node.parent as Node;
        ndParent.active = true;

        this.spCountdown.spriteFrame = this.sfCountdown[- this._gameTime - 1];
        this.spCountdown.node.getComponent(AnimationComponent)?.play();
        this._isGameStart = true;
        this.lbScore.string = this._gameScore + '';
        this.lbTime.string = Util.formatDate(new Date(constant.LIMIT_TIME * 1000), 'mm:ss');

        AudioManager.instance.stopAll();
        AudioManager.instance.playMusic(constant.AUDIO_SOUND.GAME_BGM, true);
    }

    /**
     * 如果游戏暂停则展示选择界面，否则选择结算界面
     */
    private _onSettlementShow () {
        if (this._isGameStop) {
            UIManager.instance.showDialog('choose/choose');
        } else if (this._isGameEnd) {
            UIManager.instance.showDialog('settlement/settlement', [this._gameScore]);
        }

        UIManager.instance.hideDialog("pause/pause");
        UIManager.instance.hideDialog('fightUI/fightUI');
    }

    /**
     * 根据分数展示对应的得分提示
     * @param score 分数
     * @param scoreType 分数类型
     * @param pos 提示的位置
     * @returns 
     */
    private _onGetScore (score: number, scoreType: number, pos: Vec3) {
        if (scoreType === constant.SCORE_TYPE.HIT_SPECIAL) {
            EffectManager.instance.showFightTips(constant.TIP_TYPE.SPECIAL_HIT_EXPLODE, score, pos);
            return;
        }

        //加分
        if (this._gameMode !== constant.GAME_MODE.ENDLESS || scoreType !== constant.SCORE_TYPE.BOMB) this._gameScore += score;

        if (this._gameScore < 0) this._gameScore = 0;

        this.lbScore.string = this._gameScore + '';

        //如果是无尽模式，在没击中水果或者击中炸弹且当前爱心数量大于0的情况下
        if ((this._gameMode === constant.GAME_MODE.ENDLESS && (scoreType === constant.SCORE_TYPE.NO_HIT_FRUIT || scoreType === constant.SCORE_TYPE.BOMB)) && this._heartNum > 0) {
            this._heartNum--;

            let ndHeart = this.ndHeart.children[this._heartNum].getChildByName("heart") as Node;
            let ndHeartHide = this.ndHeart.children[this._heartNum].getChildByName("heartHide") as Node;
            let aniCom = ndHeart.getComponent(AnimationComponent) as AnimationComponent;

            //隐藏爱心
            aniCom?.play();
            ndHeartHide.active = true;

            if (this._heartNum < 1) {
                this._playBoom('heartBoom/heartBoom01', () => {
                    ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GAME_END);
                });
            }

            if (scoreType === constant.SCORE_TYPE.BOMB) return;

            //界面底部出现一个破碎爱心图标，位置x等于物品离开屏幕时候的x值
            let ndHeartBreak: Node = PoolManager.instance.getNode(this.pfHeartBreak, <Node>find("Canvas"));
            this._arrNdHeartBreak.push(ndHeartBreak);

            let UICom = ndHeartBreak.getComponent(UITransform) as UITransform;
            ndHeartBreak.setPosition(pos.x, -view.getDesignResolutionSize().height / 2 + UICom.height / 2, 0);
            this.scheduleOnce(() => {
                PoolManager.instance.putNode(ndHeartBreak);
                this._arrNdHeartBreak.shift();
            }, 1);
        }

        if (scoreType === constant.SCORE_TYPE.HIT_COMBO) {
            //连击
            EffectManager.instance.showFightTips(constant.TIP_TYPE.MORE_HIT, score, pos);

            if (score >= 3) {
                let index = score < 6 ? score : score >= 6 ? 6 : score;
                AudioManager.instance.playSound(`${constant.AUDIO_SOUND.HIT}${index}`, false);
            }
        } else if (scoreType === constant.SCORE_TYPE.PRECISE_HIT) {
            //精准击中
            EffectManager.instance.showFightTips(constant.TIP_TYPE.ACCURATE_HIT, score, pos);
        } else if (scoreType === constant.SCORE_TYPE.BOMB && this._gameMode === constant.GAME_MODE.LIMIT_TIME) {
            //限时模式下击中炸弹
            EffectManager.instance.showFightTips(constant.TIP_TYPE.BOMB_HIT, score, pos);
        }
    }

    /**
     * 监听游戏结束
     */
    private _onGameEnd () {
        this._isGameStart = false;
        this._isGamePause = false;
        this._isGameEnd = true;
    }

    /**
     * 监听游戏恢复
     */
    private _onGameResume () {
        this._isGamePause = false;
        if (!this.ndBtnPause.active) {
            this.ndBtnPause.active = true;
        }
    }

    /**
     * 监听游戏停止
     */
    private _onGameStop () {
        this._isGameStart = false;
        this._isGamePause = false;
        this._isGameStop = true;
    }

    /**
     * 点击暂停按钮
     * @returns 
     */
    public onPauseBtnClick () {
        if (this._isGamePause || !this._isGameStart || this._isGameStop) return;
        this._isGamePause = true;
        this.ndBtnPause.active = false;
        ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GAME_PAUSE);
        UIManager.instance.showDialog('pause/pause');
    }

    /**
     * 播放爆炸特效（爱心或者时钟）
     * @param path 资源路径
     * @param callback 回调函数
     */
    private _playBoom (path: string, callback: Function) {
        resourceUtil.getEffect(path, (err: any, pf: any) => {
            let ndEffect = PoolManager.instance.getNode(pf, <Node>find('fightManager')) as Node;

            callback && callback();

            let aniCom = ndEffect.getComponent(AnimationComponent) as AnimationComponent;
            aniCom?.play();
            aniCom?.once(AnimationComponent.EventType.FINISHED, () => {
                PoolManager.instance.putNode(ndEffect);

                //清空fightManager节点
                let ndFightManager: Node = <Node>find('fightManager');
                while (ndFightManager.children.length) {
                    PoolManager.instance.putNode(ndFightManager?.children[0]);
                }
            });

            let arrParticle = ndEffect.getComponentsInChildren(ParticleSystemComponent);
            arrParticle.forEach((item: any) => {
                item?.clear();
                item?.stop();
                item?.play();
                item.simulationSpeed = this._scriptFightManager.gameSpeed;
            });
        });
    }

    /**
     * 1秒内点击右上角钻石3次出现调试信息
     */
    public onBtnDebugClick () {
        let cb = () => {
            this._debugClickTimes = 0;
            clearTimeout(this._debugTimer);
            this._debugTimer = null!;
        }

        if (!this._debugTimer) {
            this._debugTimer = setTimeout(() => {
                cb();
            }, 1000)
        }

        this._debugClickTimes += 1;

        if (this._debugClickTimes > 2 && !profiler.isShowingStats()) {
            profiler.showStats();
            cb();
        } else if (profiler.isShowingStats()) {
            profiler.hideStats();
        }
    }

    update (deltaTime: number) {
        if (!this._isGameStart || this._isGamePause) {
            return;
        }

        this._raiseTime += deltaTime * this._scriptFightManager.gameSpeed;

        //每隔一段时间去检查
        if (this._raiseTime < this._updateInterval) {
            return;
        }

        this._raiseTime = 0;
        this._gameTime++;

        //刷新榴莲下次进入屏幕的时间
        if (this._durianEnterTime < this._gameTime) {
            this._durianEnterTime += constant.DURIAN_NEXT_TIME;
            ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_DURIAN_ENTER)
        }

        //根据当前游戏累计时长设置增加对应游戏难度
        if (this._scriptFightManager.difficulty <= constant.GAME_DIFFICULTY.length && constant.GAME_DIFFICULTY[this._scriptFightManager.difficulty - 1] < this._gameTime) {
            this._scriptFightManager.difficulty++;
        }

        let ndCountDownParent = this.spCountdown.node.parent as Node;

        //依次展示321动画，结束后隐藏该节点
        if (this._gameTime < 0) {
            ndCountDownParent.active = true;
            this.spCountdown.spriteFrame = this.sfCountdown[-this._gameTime - 1];
            this.spCountdown.node.getComponent(AnimationComponent)?.play();
        } else if (this._gameTime === 0) {
            ndCountDownParent.active = false;
        }

        if (this._gameMode !== constant.GAME_MODE.LIMIT_TIME) return;

        //更新左上角倒计时
        let gameTime = this._gameTime > 0 ? this._gameTime : 0;
        this.lbTime.string = Util.formatDate(new Date((constant.LIMIT_TIME - gameTime) * 1000), 'mm:ss');

        //倒计时还有3秒时每隔1秒播放一次音效
        let countdown = constant.LIMIT_TIME - this._gameTime;
        if (countdown === 3 || countdown === 2 || countdown === 1) {
            AudioManager.instance.playSound(constant.AUDIO_SOUND.COUNTDOWN);
        } else if (countdown === 0) {
            AudioManager.instance.playSound(constant.AUDIO_SOUND.TIME_OVER);
        }

        //播放时钟爆炸特效
        if (this._gameTime >= constant.LIMIT_TIME) {
            this._playBoom('clockBoom/clockBoom01', () => {
                ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GAME_END);
            });
        }
    }
}
