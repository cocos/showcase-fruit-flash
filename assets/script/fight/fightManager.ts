import { Fruit } from './fruit';
import { _decorator, Component, Node, Vec3, AnimationState, Prefab, CameraComponent, view, math, director, AnimationComponent, ParticleSystemComponent, AnimationClip, find, screen } from 'cc';
import { ClientEvent } from '../framework/clientEvent';
import { constant } from '../framework/constant';
import { LocalConfig } from '../framework/localConfig';
import { PoolManager } from '../framework/poolManager';
import { resourceUtil } from '../framework/resourceUtil';
import { UIManager } from '../framework/uiManager';
import { Util } from '../framework/util';
const { ccclass, property } = _decorator;
//战斗管理脚本
@ccclass('FightManager')
export class FightManager extends Component {

    @property(CameraComponent)
    public cameraCom: CameraComponent = null!;//相机组件

    public isGameEnd: boolean = false;//游戏是否结束
    public isGameStart: boolean = false;//游戏是否开始
    public isGamePause: boolean = false;//游戏是否结束
    public gameSpeed: number = 1;//游戏速度
    public fruitZ: any = {};//包含当前创建的物品（水果、炸弹）
    public difficulty: number = 0;//难度
    public static isGameInit: boolean = false;//游戏是否初始化

    private _updateInterval: number = 0;//水果间隔多久展示
    private _queue: any[] = [];//子片段数组（fragment.csv中的某行）
    private _currentFragmentInfo: any = null!;//当前子片段信息
    private _gameType: number = constant.GAME_MODE.ENDLESS;//游戏类型
    private _lastGameSpeed: number = 0;//记录游戏暂停时的游戏速度
    private _updateTimer: number = 0;//累计时间
    private _screenPos: Vec3 = new Vec3();//屏幕坐标

    start() {
        // Your initialization goes here.
    }

    onEnable() {
        ClientEvent.on(constant.EVENT_NAME.ON_GAME_START, this._gameStart, this);
        ClientEvent.on(constant.EVENT_NAME.ON_GAME_END, this._onGameEnd, this);
        ClientEvent.on(constant.EVENT_NAME.ON_GAME_PAUSE, this._onGamePause, this);
        ClientEvent.on(constant.EVENT_NAME.ON_GAME_RESUME, this._onGameResume, this);
        ClientEvent.on(constant.EVENT_NAME.ON_GAME_STOP, this._onGameStop, this);
        ClientEvent.on(constant.EVENT_NAME.ON_DURIAN_ENTER, this._onDurianEnter, this);
        ClientEvent.on(constant.EVENT_NAME.ON_GAME_SPEED_CHANGE, this._onGameSpeedChange, this);
    }

    onDisable() {
        ClientEvent.off(constant.EVENT_NAME.ON_GAME_START, this._gameStart, this);
        ClientEvent.off(constant.EVENT_NAME.ON_GAME_END, this._onGameEnd, this);
        ClientEvent.off(constant.EVENT_NAME.ON_GAME_PAUSE, this._onGamePause, this);
        ClientEvent.off(constant.EVENT_NAME.ON_GAME_RESUME, this._onGameResume, this);
        ClientEvent.off(constant.EVENT_NAME.ON_GAME_STOP, this._onGameStop, this);
        ClientEvent.off(constant.EVENT_NAME.ON_DURIAN_ENTER, this._onDurianEnter, this);
        ClientEvent.off(constant.EVENT_NAME.ON_GAME_SPEED_CHANGE, this._onGameSpeedChange, this);
    }

    /**
     * 游戏开始
     * @param gameType 
     */
    private _gameStart(gameType: number) {
        this._gameType = gameType;

        this.gameSpeed = 1;
        this.isGamePause = false;
        this.isGameStart = true;
        this.isGameEnd = false;
        
        UIManager.instance.showDialog('fightUI/fightUI', [this, this._gameType]);

        this.difficulty = 1;
        this._getFragment();
    }

    /**
     * 获取片段
     * @returns 
     */
    private _getFragment() {
        this._updateTimer = 0;
        this._updateInterval = 0;
        
        //根据难度获取对应片段
        let dictFragment = LocalConfig.instance.getAllFragmentByDifficulty(this.difficulty);
        let arr = Object.keys(dictFragment);

        //如果获取不到则降低难度
        if (!arr.length) {
            this.difficulty--;
            this._getFragment();
            return;
        }

        let random = Util.getRandomInt(0, arr.length - 1);
        this._queue = dictFragment[arr[random]];

        //从小到大
        this._queue.sort((a, b) => {
            return parseInt(a.ID) - parseInt(b.ID);
        });

        this._getFragmentItem();
    }

    /**
     * 获取子片段
     */
    private _getFragmentItem() {
        this._currentFragmentInfo = this._queue[0];
        this._updateInterval = this._currentFragmentInfo.time;
    }

    /**
     * 从屏幕下方往上丢出一个物品（水果、道具、炸弹等）
     * @returns 
     */
    private _throwFragmentItem() {
        if (!this._queue.length) {
            this._getFragment();
            return;
        }

        this._createItem(this._currentFragmentInfo);

        //更新片段
        this._queue.shift();

        if (this._queue.length) this._getFragmentItem();
    }

    /**
     * 监听游戏结束
     */
    private _onGameEnd() {
        this.isGameStart = false;
        this.isGamePause = false;
        this.isGameEnd = true;
    }

    /**
     * 监听游戏暂停
     * @returns 
     */
    private _onGamePause() {
        if (!this.isGameStart) return;

        this.isGamePause = true;
        this._lastGameSpeed = this.gameSpeed;
        this.gameSpeed = 1 / 100000000;

        ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GAME_SPEED_CHANGE, this.gameSpeed);

        //暂停场景内动画播放
        let arrAni: AnimationComponent[] = <AnimationComponent[]>director.getScene()?.getComponentsInChildren(AnimationComponent);
        arrAni.forEach((element: AnimationComponent) => {
            element.pause();
        });

        //降低场景内粒子播放速度
        let arrParticle: ParticleSystemComponent[] = <ParticleSystemComponent[]>director.getScene()?.getComponentsInChildren(ParticleSystemComponent);
        arrParticle.forEach((element: ParticleSystemComponent) => {
            element.simulationSpeed = this.gameSpeed;
        });
    }

    /**
     * 监听游戏恢复
     * @returns 
     */
    private _onGameResume() {
        if (!this.isGamePause) return;

        this.isGamePause = false;
        this.gameSpeed = this._lastGameSpeed;

        ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GAME_SPEED_CHANGE, 1 / this._lastGameSpeed);

        //恢复场景内动画播放
        let arrAni: AnimationComponent[] = <AnimationComponent[]>director.getScene()?.getComponentsInChildren(AnimationComponent);
        arrAni.forEach((element: AnimationComponent) => {
            element.resume();
        });

        //更新场景内粒子播放速度
        let arrParticle: ParticleSystemComponent[] = <ParticleSystemComponent[]>director.getScene()?.getComponentsInChildren(ParticleSystemComponent);
        arrParticle.forEach((element: ParticleSystemComponent) => {
            element.simulationSpeed = this.gameSpeed;
        });
    }

    /**
     * 监听游戏停止
     */
    private _onGameStop() {
        this._onGameResume();
        this._onGameEnd();
        
        //回收所有子节点
        while (this.node.children.length) {
            PoolManager.instance.putNode(this.node.children[0]);
        }

        //重置相机
        this.cameraCom?.node.parent?.setWorldPosition(0, 0, 0);

        if (this.cameraCom.fov === 30) {
            let aniCom = this.cameraCom?.node.getComponent(AnimationComponent);
            aniCom?.stop();
            let state = aniCom?.getState('camera01') as AnimationState;
            state.wrapMode = AnimationClip.WrapMode.Reverse;
            aniCom?.play();
        }

        //回收特效节点
        PoolManager.instance.putNode(<Node>find('Canvas')?.getChildByName('specialHit'));
    }

    /**
     * 监听榴莲飞入
     */
    private _onDurianEnter() {

        //榴莲数据
        let durianInfo = {
            positionX: -500,
            forceX: 100,
            forceY: 160,
            fruitId: 1007
        };
        
        //实际视图大小和设计分辨率比例
        let radio: number = screen.windowSize.width / constant.DESIGN_RESOLUTION.WIDTH > 3 ? 3 : screen.windowSize.width / constant.DESIGN_RESOLUTION.WIDTH;

        durianInfo.forceX = 100 * radio;

        //默认初始为屏幕左边往左500的位置，随即判断如果大于0.5则为屏幕右边往右500的位置
        if (math.random() > 0.5) {
            durianInfo.positionX = constant.DESIGN_RESOLUTION.WIDTH - durianInfo.positionX;
        }

        this._createItem(durianInfo);
    }

    /**
     * 根据子片段生成对应物品
     * @param fragmentInfo 
     */
    private _createItem(fragmentInfo: any) {
        let fruitInfo: any;

        if (fragmentInfo.fruitId === -1) {
            //普通水果
            let arr: any = LocalConfig.instance.queryAll('fruit', 'type', 0);
            let i = Util.getRandomInt(0, Object.keys(arr).length - 1);
            fruitInfo = arr[Object.keys(arr)[i]];
        } else {
            //其他物品
            fruitInfo = LocalConfig.instance.queryByID('fruit', fragmentInfo.fruitId);
        }


        //实际视图大小和设计分辨率比例
        let ratio = constant.DESIGN_RESOLUTION.WIDTH / screen.windowSize.width;
        
        let x = fragmentInfo.positionX / ratio;
        let z = 0;

        //如果有物品，则z往上加
        while (!(typeof this.fruitZ[z] === 'undefined' || this.fruitZ[z] == null || (this.fruitZ[z].name && this.fruitZ[z].parent === null))) {
            z += constant.INTERVAL_PER_LAYER_DISTANCE;
        }

        //如果是特殊水果则z为负
        let fruitType = fruitInfo.type;
        if (fruitType === constant.FRUIT_TYPE.SPECIAL) {
            z = -constant.INTERVAL_PER_LAYER_DISTANCE;
        }

        //设置屏幕坐标，z越大离相机越远
        this._screenPos.set(x, -100 / ratio, (1 + z) / (this.cameraCom.far - this.cameraCom.near));

        //物品世界坐标
        let worPos = new Vec3();
        this.cameraCom.screenToWorld(this._screenPos, worPos);

        // console.log("screenPos.z", (1 + z) / (1000 - 1), "z: ", z, "worPos", worPos);

        this.fruitZ[z] = 1;

        resourceUtil.getFruit(fruitInfo.prefab, (err: any, pf: Prefab) => {
            let ndFruit = PoolManager.instance.getNode(pf, this.node) as Node;
            this.fruitZ[z] = ndFruit;
            ndFruit.setWorldPosition(worPos);
            let scriptFruit = ndFruit.getComponent(Fruit) as Fruit;
            scriptFruit.show(this, fragmentInfo, fruitInfo);
        });
    }

    /**
     * 更新fightManger节点下的动画和粒子播放速度
     * @param speed 速度
     */
    private _onGameSpeedChange(speed: number) {
        let arrAni: AnimationComponent[] = this.node.getComponentsInChildren(AnimationComponent);
        arrAni.forEach((element: AnimationComponent) => {
            let aniName = element?.defaultClip?.name;
            if (aniName) {
                let aniState = element.getState(aniName);
                aniState.speed = speed;
            }
        });

        let arrParticle: ParticleSystemComponent[] = this.node.getComponentsInChildren(ParticleSystemComponent);
        arrParticle.forEach((element: ParticleSystemComponent) => {
            element.simulationSpeed = speed;
        });
    }

    update(deltaTime: number) {
        if (!this.isGameStart) {
            if (this.isGameEnd && this.node.children.length < 1) {
                this.isGameEnd = false;
                ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_SETTLEMENT_SHOW);
            }
            return;
        }

        if (this.isGamePause) return;

        // console.log(this.updateTimer);
        // console.log(this.updateInterval);

        this._updateTimer += deltaTime * this.gameSpeed;

        //达到目标时间间隔，则从屏幕底下往上扔出一个水果
        if (this._updateTimer < this._updateInterval) {
            return;
        }

        this._throwFragmentItem();
    }
}
