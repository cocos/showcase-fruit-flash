import { Util } from './../framework/util';
import { PoolManager } from './../framework/poolManager';
import { ClientEvent } from './../framework/clientEvent';
import { _decorator, Component, Node, Vec3, Quat, ColliderComponent, RigidBodyComponent, math, AnimationState, view, director, CameraComponent, AnimationComponent, Prefab, Vec2, toDegree, ParticleSystemComponent, AnimationClip, find, ModelComponent, screen, game } from 'cc';
import { AudioManager } from '../framework/audioManager';
import { constant } from '../framework/constant';
import { resourceUtil } from '../framework/resourceUtil';
import { EffectManager } from './effectManager';
import { FightManager } from './fightManager';
import { SpecialHit } from '../ui/common/specialHit';
const { ccclass, property } = _decorator;

let q_1: Quat = new Quat();//临时变量
let v2_1: Vec2 = new Vec2();//临时变量，向量差
let v2_2 = new Vec2();//临时变量
let v2_3 = new Vec2();//临时变量
let v3_1: Vec3 = new Vec3();//临时变量

//物品（水果、炸弹）脚本
@ccclass('Fruit')
export class Fruit extends Component {
    @property(Node)
    public onePieceNode: Node = null!;//完整的物品（水果、炸弹）节点

    @property(Node)
    public leftPieceNode: Node = null!;//左半边物品（水果、炸弹）节点

    @property(Node)
    public rightPieceNode: Node = null!;//右半边物品（水果、炸弹）节点

    @property(Prefab)
    public effectPrefabArray: Prefab[] = [];//物品（水果、炸弹）爆炸特效数组

    public colliderOne: ColliderComponent = null!;//整体物品（水果、炸弹）对应碰撞器
    public fruitInfo: any = null!;//物品（水果、炸弹）信息
    public isTriggered: boolean = false;//是否被触碰到

    private _rigidBodyOne: RigidBodyComponent = null!;//整体物品（水果、炸弹）的刚体组件
    private _rigidBodyLeft: RigidBodyComponent = null!;//物品（水果、炸弹）左半边的刚体组件
    private _rigidBodyRight: RigidBodyComponent = null!;//物品（水果、炸弹）右半边的刚体组件
    private _rotationOne: Quat = new Quat();//整体物品本地旋转
    private _rotationLeft: Quat = new Quat();//左半边物品本地旋转
    private _rotationRight: Quat = new Quat();//右半边物品本地旋转
    private _positionOne: Vec3 = new Vec3();//整体物品位置
    private _positionLeft: Vec3 = new Vec3();//左半边物品位置
    private _positionRight: Vec3 = new Vec3();//右半边物品位置
    private _scaleOne: Vec3 = new Vec3();//物品整体缩放大小
    private _ndTrail: Node = null!;//炸弹拖尾节点
    private _gameCamera: CameraComponent = null!;//3D相机组件
    private _scriptFightManager: FightManager = null!;//战斗管理脚本
    private _triggerNum: number = 0;//榴莲切割次数
    private _ndSuperCut: Node = null!;//榴莲切割特效节点
    private _ndBoomEffect: Node = null!;//爆炸特效节点
    private _timeTrigger: number = 0;//榴莲可以点击的时间
    private _hitPoint: Vec3 = new Vec3();//世界坐标系下的击中点
    private _endTouchPos: Vec2 = null!;//滑动终止位置
    private _previousPos: Vec2 = null!;//上一次的划中水果的位置,也就是上一次的endTouchPos
    private _scriptSpecialHit: SpecialHit = null!;//多次连击提示脚本
    private _screenPos: Vec3 = new Vec3();//屏幕坐标
    private _forcePoint: Vec3 = new Vec3(1, 0, 0);//整体物品作用点，相当于刚体的质心
    private _forcePoint1: Vec3 = new Vec3(1, 0, 0);//左半边物品作用点，相当于刚体的质心
    private _forcePoint2: Vec3 = new Vec3(1, 0, 0);//右半边物品作用点，相当于刚体的质心
    private _force: Vec3 = new Vec3();//力
    private _force1: Vec3 = new Vec3();//力
    private _force2: Vec3 = new Vec3();//力
    private _rotateCenterPoint: Vec3 = new Vec3();//旋转中心
    private _forceOne: Vec3 = new Vec3();//作用于整体物品的力
    private _forceLeft: Vec3 = new Vec3();//作用于左边物品的力
    private _forceRight: Vec3 = new Vec3();//作用于右边物品的力
    private _uiPoint1: Vec3 = new Vec3();//屏幕坐标
    private _uiPoint2: Vec3 = new Vec3();//屏幕坐标
    private _uiPoint3: Vec3 = new Vec3();//屏幕坐标
    private _velocity: Vec3 = new Vec3();//刚体速度
    private _scale: Vec3 = new Vec3();//缩放值

    onLoad() {
        //优化网格清理 
        let models: ModelComponent[] = this.node.getComponentsInChildren(ModelComponent);
        models.forEach((value: ModelComponent) => {
            value.mesh?._nativeAsset.slice(0, 0);
        });
        
        this._gameCamera = director.getScene()?.getComponentInChildren(CameraComponent) as CameraComponent;

        //先展示整体水果，隐藏左右两半水果(等水果被切后onPieNode节点隐藏，左右两半的节点展示并向外弹开)
        this.onePieceNode.active = true;
        if (this.leftPieceNode) this.leftPieceNode.active = false;
        if (this.rightPieceNode) this.rightPieceNode.active = false;

        //获取刚体组件
        this._rigidBodyOne = this.onePieceNode.getComponent(RigidBodyComponent) as RigidBodyComponent;
        if (this.leftPieceNode) this._rigidBodyLeft = this.leftPieceNode.getComponent(RigidBodyComponent) as RigidBodyComponent;
        if (this.rightPieceNode) this._rigidBodyRight = this.rightPieceNode.getComponent(RigidBodyComponent) as RigidBodyComponent;

        //整体水果碰撞器
        this.colliderOne = this.onePieceNode.getComponent(ColliderComponent) as ColliderComponent;

        //获取初始角度
        this._rotationOne = this.onePieceNode.getRotation();
        if (this.leftPieceNode) this._rotationLeft = this.leftPieceNode.getRotation();
        if (this.rightPieceNode) this._rotationRight = this.rightPieceNode.getRotation();

        //获取初始位置
        this._positionOne = this.onePieceNode.getPosition();
        if (this.leftPieceNode) this._positionLeft = this.leftPieceNode.getPosition();
        if (this.rightPieceNode) this._positionRight = this.rightPieceNode.getPosition();

        this._scaleOne.set(this.node.scale);
    }

    onEnable() {
        this.isTriggered = false;

        this.onePieceNode.on('onTrigger', this._onTrigger, this);

        ClientEvent.on(constant.EVENT_NAME.ON_GAME_SPEED_CHANGE, this._onGameSpeedChange, this);
    }

    onDisable() {
        this.onePieceNode.off('onTrigger', this._onTrigger, this);

        ClientEvent.off(constant.EVENT_NAME.ON_GAME_SPEED_CHANGE, this._onGameSpeedChange, this);
    }

    start() {
        // Your initialization goes here.
    }

    /**
     * 初始化水果
     * @param scriptFightManager 战斗管理脚本
     * @param fragmentInfo 子片段信息
     * @param fruitInfo //水果信息
     * @returns 
     */
    public show(scriptFightManager: FightManager, fragmentInfo: any, fruitInfo: any) {
        this._scriptFightManager = scriptFightManager;
        this._triggerNum = 0;
        this.fruitInfo = fruitInfo;

        //展示整体水果和开启整体水果的刚体，隐藏左右两半的水果（一个水果模型包括完整和左右两半，当击中水果后整体水果消失，左右两半水果展示出来）
        this.colliderOne.enabled = true;
        this.onePieceNode.active = true;
        if (this.leftPieceNode) this.leftPieceNode.active = false;
        if (this.rightPieceNode) this.rightPieceNode.active = false;

        this.onePieceNode.setRotation(this._rotationOne);
        if (this.leftPieceNode) this.leftPieceNode.setRotation(this._rotationLeft);
        if (this.rightPieceNode) this.rightPieceNode.setRotation(this._rotationRight);

        this.onePieceNode.setPosition(this._positionOne);
        if (this.leftPieceNode) this.leftPieceNode.setPosition(this._positionLeft);
        if (this.rightPieceNode) this.rightPieceNode.setPosition(this._positionRight);

        //清除刚体状态
        this._rigidBodyOne.clearState();
        if (this.rightPieceNode) this._rigidBodyRight.clearState();
        if (this.leftPieceNode) this._rigidBodyLeft.clearState();

        //解决近大远小的问题：保证离摄像机不管远近，同类水果大小看起来大体一致
        //(0 - this.node.position.z) 为距离
        //每隔0.4就多一倍大小
        let scale = (0 - this.node.position.z) / constant.INTERVAL_PER_LAYER_DISTANCE * this.fruitInfo.scale;
        this.node.setScale(this._scaleOne.x + scale, this._scaleOne.y + scale, this._scaleOne.z + scale);
   
        let forceX = fragmentInfo.forceX;

        this._gameCamera?.worldToScreen(this.node.position, this._screenPos)
        
        //如果水果从右边出来则forceX为-forceX
        if (this._screenPos.x > screen.windowSize.width / 2) {
            forceX = -forceX;
        }

        //解决近高远低的问题：+15的原因是初始位置从-100调整为-300 为统一高度，y的力统一加15
        //(0 - this.node.position.z)是水果距离相机多远
        //(0 - this.node.position.z) / constant.INTERVAL_PER_LAYER_DISTANCE 是距离换算为层有几层
        let forceY = (0 - this.node.position.z) / constant.INTERVAL_PER_LAYER_DISTANCE * constant.INTERVAL_PER_LAYER_FORCE + fragmentInfo.forceY + 15;
        
        //帧率低则Y轴的力也降低
        let frameRatio =  Number(game.frameRate) / constant.GAME_INIT_FRAME;

        //给水果施加力
        this._force.set(forceX * this._scriptFightManager.gameSpeed * frameRatio, forceY * this._scriptFightManager.gameSpeed * frameRatio, 0);
        this._rigidBodyOne.applyForce(this._force, this._forcePoint);

        //播放对应音效
        if (this.fruitInfo.type === constant.FRUIT_TYPE.SPECIAL) {
            AudioManager.instance.playSound(constant.AUDIO_SOUND.DURIAN_FLY, true);
            AudioManager.instance.pauseSingleSound(constant.AUDIO_SOUND.BOMB_FLY);
        } else if (this.fruitInfo.type === constant.FRUIT_TYPE.BOMB) {
            AudioManager.instance.playSound(constant.AUDIO_SOUND.BOMB_FLY, true);
        } else {
            AudioManager.instance.playSound(constant.AUDIO_SOUND.LAUNCH_FRUIT, false);
        }

        //播放炸弹拖尾特效
        if (this.fruitInfo.trailPath && this.fruitInfo.type === constant.FRUIT_TYPE.BOMB) {
            //炸弹引线节点
            let ndBombDetonator = this.onePieceNode.getChildByName("detonator") as Node;

            resourceUtil.getEffect(this.fruitInfo.trailPath, (err: any, pf: Prefab) => {
                //拖尾特效挂到炸弹引线上
                this._ndTrail = PoolManager.instance.getNode(pf, ndBombDetonator);
                let particleCom: ParticleSystemComponent = <ParticleSystemComponent>this._ndTrail.getComponent(ParticleSystemComponent);
                
                if (this.fruitInfo.type === constant.FRUIT_TYPE.BOMB) {
                    particleCom = <ParticleSystemComponent>this._ndTrail.getComponentInChildren(ParticleSystemComponent);
                }
                particleCom.simulationSpeed = this._scriptFightManager.gameSpeed;
                particleCom.clear();
                particleCom.stop();
                particleCom.play();
                this._ndTrail.setScale(Number(this.fruitInfo.trailScale), Number(this.fruitInfo.trailScale), Number(this.fruitInfo.trailScale));
            });
        }
    }

    /**
     * 水果被玩家划到触发
     * @param hitPoint 世界坐标系下的击中点
     * @param endTouchPos 滑动终止位置 
     * @param previousPoint 上一次的划中水果的位置,也就是上一次的endTouchPos
     * @returns 
     */
    private _onTrigger(hitPoint: Vec3, endTouchPos: Vec2, previousPoint: Vec2) {
        if (!this._scriptFightManager.isGameStart || this._scriptFightManager.isGamePause || !this.isTriggered || this._gameCamera.worldToScreen(this.onePieceNode.worldPosition).y < -400) {
            return;
        }

        this._hitPoint = hitPoint;
        this._endTouchPos = endTouchPos.clone();
        this._previousPos = previousPoint.clone();

        // console.log("endTouchPos", endTouchPos, "previousPoint", previousPoint)

        this._gameCamera?.convertToUINode(this.onePieceNode.worldPosition, <Node>find("Canvas"), this._uiPoint1);

        //如果是特殊水果（榴莲）且还没被切开
        if (this.fruitInfo.type === constant.FRUIT_TYPE.SPECIAL && this.onePieceNode.active) {
            if (!this._triggerNum) {

                //降低游戏速度
                this._scriptFightManager.gameSpeed = 1 / 1000;
                ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GAME_SPEED_CHANGE, this._scriptFightManager.gameSpeed);

                //设置相机位置跟榴莲的x、y保持一致，z值保持不变
                let pos = this._gameCamera?.node.parent?.worldPosition as Vec3;
                this._gameCamera?.node.parent?.setWorldPosition(this.onePieceNode.worldPosition.x, this.onePieceNode.worldPosition.y, pos?.z);

                //播放相机旋转动画
                let aniCom = this._gameCamera?.node.getComponent(AnimationComponent) as AnimationComponent;
                let aniState = aniCom?.getState('camera01') as AnimationState;
                aniState.wrapMode = AnimationClip.WrapMode.Normal;
                aniCom?.play();

                this._timeTrigger = 5;
            }

            this._triggerNum++;

            if (this._triggerNum > 1) {

                //播放榴莲击中文字
                if (!this._scriptSpecialHit) {
                    this._playSpecialHit(this._uiPoint1);
                } else {
                    this._scriptSpecialHit.show(this._triggerNum);
                }

                //每次点击的时候播放一次抖动的动画效果
                let aniCom = this._gameCamera?.node.getComponent(AnimationComponent);
                aniCom?.play('camera02');
                
                //当划中次数是10的倍数时则移动随机x、y值
                if (this._triggerNum % 10 === 0) {
                    let pos: Vec3 = this._gameCamera?.node.parent?.worldPosition as Vec3;
                    let x = pos.x + (math.random() > 0.5 ? math.randomRange(0.1, 0.2) : -math.randomRange(0.1, 0.2));
                    let y = pos.y + (math.random() > 0.5 ? math.randomRange(0.1, 0.2) : -math.randomRange(0.1, 0.2));
                    console.log('camera', (x - pos.x) + ':' + (y - pos.y))
                    this._gameCamera?.node.parent?.setWorldPosition(x, y, pos.z);
                }
            }

            this._playSuperCut();

            //击中一次加一分
            ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GET_SCORE, 1, constant.SCORE_TYPE.NORMAL, this._uiPoint1);

            //随机播放指定的音效
            AudioManager.instance.playSound(Math.random() >= 0.5 ? constant.AUDIO_SOUND.CUT_FRUIT_1 : constant.AUDIO_SOUND.CUT_FRUIT_2, false);
        } else if (this.fruitInfo.type === constant.FRUIT_TYPE.BOMB) {
            this.colliderOne.enabled = false;

            //划到炸弹则扣10分，且播放爆炸效果
            this._playBoom(() => {
                ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GET_SCORE, -10, constant.SCORE_TYPE.BOMB, this._uiPoint1);
            });
        } else {
            //划到普通水果
            this.colliderOne.enabled = false;
            ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GET_SCORE, 1, constant.SCORE_TYPE.NORMAL, this._uiPoint1);

            //精准命中再加10分
            if (this._hitCenter(endTouchPos, previousPoint)) ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GET_SCORE, 10, constant.SCORE_TYPE.PRECISE_HIT, this._uiPoint1);
            
            this._playBoom();

            AudioManager.instance.playSound(Math.random() >= 0.5 ? constant.AUDIO_SOUND.CUT_FRUIT_1 : constant.AUDIO_SOUND.CUT_FRUIT_2, false);

            this._explode(hitPoint, 1);
        }
    }

    /**
     * 判断水果是否离开屏幕
     * @param node 
     * @returns 
     */
    private _offScreen(node: Node) {
        return node && node.active && this._gameCamera.worldToScreen(node.worldPosition).y < (-200 / 720 * screen.windowSize.height);
    }
    
    /**
     * 水果切两半后的物理运动
     * @param hitPoint 击中位置
     * @param force 力
     */
    private _explode(hitPoint: Vec3, force: number) {
        PoolManager.instance.putNode(this._ndTrail);

        //隐藏完整的水果，展示分成两半的水果
        this.onePieceNode.active = false;
        this.leftPieceNode.active = true;
        this.rightPieceNode.active = true;
        this.leftPieceNode.setPosition(this.onePieceNode.getPosition());
        this.rightPieceNode.setPosition(this.onePieceNode.getPosition());

        //旋转到对应切面
        Vec2.subtract(v2_1, this._previousPos, this._endTouchPos);
        
        //当前向量和指定向量角度，用来判断左右边
        let angle1 = new Vec2(0, 1).signAngle(Vec2.normalize(v2_1, v2_1));

        //绕着z轴旋转
        Quat.rotateZ(q_1, this.leftPieceNode.rotation, angle1);

        v3_1.set(v2_1.x, v2_1.y, 0);
        this.leftPieceNode.setRotation(q_1);
        this.rightPieceNode.setRotation(q_1);

        Vec3.multiplyScalar(this._scale, this._scaleOne, 1 / this.fruitInfo.scale);

        let radio = Number(game.frameRate) / constant.GAME_INIT_FRAME;

        ////设置左半边
        //随机给两片水果反弹力
        let angle = math.toRadian(90);

        //绕z轴旋转指定弧度
        Vec3.rotateZ(this._force1, v3_1, this._rotateCenterPoint, angle);

        Vec3.multiplyScalar(this._force1, this._force1, Util.getRandomInt(30, 40) * this._scriptFightManager.gameSpeed * force * radio);

        this._force1.z = 0;

        //作用点
        this._forcePoint1.set(angle1 > 0 ? -this._scale.x : this._scale.x, angle1 > 0 ? -this._scale.y : this._scale.y, this._scale.z);

        //左半边 刚体施加力
        this._rigidBodyLeft.applyForce(this._force1, this._forcePoint1);

        ////设置右半边
        angle = math.toRadian(-90);

        Vec3.rotateZ(this._force2, v3_1, this._rotateCenterPoint, angle);
        Vec3.multiplyScalar(this._force2, this._force2, Util.getRandomInt(30, 40) * this._scriptFightManager.gameSpeed * force * radio);
        this._force2.z = 0;

        this._forcePoint2.set(angle1 > 0 ? -this._scale.x : this._scale.x, angle1 > 0 ? -this._scale.y : this._scale.y, this._scale.z);
        this._rigidBodyRight.applyForce(this._force2, this._forcePoint2);
    }

    /**
     * 播放爆炸特效
     * @param callback 回调函数
     */
    private _playBoom(callback?: Function) {
        let r = Util.getRandomInt(0, this.effectPrefabArray.length - 1);
        
        this._ndBoomEffect = PoolManager.instance.getNode(this.effectPrefabArray[r], this.node.parent as Node);

        if (this.fruitInfo.type === constant.FRUIT_TYPE.BOMB) {
            PoolManager.instance.putNode(this.node);
            PoolManager.instance.putNode(this._ndTrail);
            let animation = this._gameCamera?.node.getComponent(AnimationComponent) as AnimationComponent;
            //抖动动画
            animation?.play('cameraBomb');

            AudioManager.instance.stopSingleSound(constant.AUDIO_SOUND.BOMB_FLY);
            AudioManager.instance.playSound(constant.AUDIO_SOUND.BOMB_EXPLODE, false);
        }

        if (this.leftPieceNode) {
            let v = new Vec2();
            Vec2.subtract(v, this._endTouchPos, this._previousPos);
            // console.log('eulerAnglesLeft1', v);

            //两向量弧度
            let angle = Vec2.angle(new Vec2(0, 1), Vec2.normalize(v, v));

            //弧度转角度
            let degree = math.toDegree(angle);

            let z: number = 0;
            if (v.x === 0) {
                z = degree;
            } else if (v.x > 0 && v.y > 0) {//第一象限
                z = -degree;
            } else if (v.x > 0 && v.y <= 0) {//第四象限
                z = -degree;
            } else if (v.x < 0 && v.y >= 0) {//第二象限
                z = degree;
            } else if (v.x < 0 && v.y < 0) {//第三象限
                z = degree;
            }

            //改变z轴运行后x，y会跟着改变写死初始值
            this._ndBoomEffect.setRotationFromEuler(90, 0, z);
        }

        //解决摄像机因左右，前后造成的显示问题
        let offsetZ = (3 + this.onePieceNode.worldPosition.z) / 3;
        
        this._ndBoomEffect.setWorldPosition(this.onePieceNode.worldPosition.x + 1.7 * offsetZ * this.onePieceNode.worldPosition.x, this.onePieceNode.worldPosition.y - 0.05 * offsetZ * this.onePieceNode.worldPosition.y, -3);

        //粒子大小
        let particleScale = this.fruitInfo.particleScale + 1.5;

        this._ndBoomEffect.setScale(particleScale, particleScale, particleScale);

        if (this.fruitInfo.type !== constant.FRUIT_TYPE.BOMB) {
            let ndEffect: Node = this._ndBoomEffect.getComponentInChildren(ParticleSystemComponent)?.node as Node;
            ndEffect.setWorldPosition(this.onePieceNode.worldPosition.x, this.onePieceNode.worldPosition.y, this.onePieceNode.worldPosition.z);

            //z值越小，即离相机越来越远，则粒子的缩放越大
            let scale = this.fruitInfo.particleScale + (0 - this.node.position.z) / 1.5 * this.fruitInfo.particleScale;

            // console.log('aniNode scale', scale, -this.node.position.z, this.fruitInfo.particleScale);
            ndEffect.setWorldScale(scale, scale, scale);
        }

        EffectManager.instance.playEffect(this._ndBoomEffect, true, true, this._scriptFightManager.gameSpeed, true, null, ()=>{
            callback && callback();
        })
    }

    /**
     * 判断是否精准击中
     * @param endTouchPos 
     * @param previousPoint 
     * @returns 
     */
    private _hitCenter(endTouchPos: Vec2, previousPoint: Vec2) {
        let screenPos: Vec3 = this._gameCamera?.worldToScreen(this.node.worldPosition);
        Vec2.subtract(v2_2, endTouchPos, previousPoint);
        Vec2.subtract(v2_3, endTouchPos, new Vec2(screenPos.x, screenPos.y));
        let angle = Vec2.angle(v2_2, v2_3);
        let degree = Math.abs(toDegree(angle));
        // console.log('hitCenter', degree);
        if (180 - degree < 5) return true;
        return false;
    }

    /**
     * 根据游戏速度改变对应刚体
     * @param speed 游戏速度
     * @param explode 是否爆炸
     * @param hitPoint 击中点
     * @param endTouchPos
     * @param previousPoint 
     * @returns 
     */
    private _onGameSpeedChange(speed: number, explode: boolean, hitPoint: Vec3, endTouchPos: Vec2, previousPoint: Vec2) {
        if (this.fruitInfo.type === constant.FRUIT_TYPE.SPECIAL && explode) return;
        if (this.onePieceNode.active && explode && this.fruitInfo.type === constant.FRUIT_TYPE.NORMAL) {
            this._onTrigger(hitPoint, endTouchPos, previousPoint);
            return;
        }

        if (this.rightPieceNode && this.rightPieceNode.active) {
            this._setVelocity(this._rigidBodyRight, speed);
        }

        if (this.leftPieceNode && this.leftPieceNode.active) {
            this._setVelocity(this._rigidBodyLeft, speed);
        }

        if (this.onePieceNode.active) {
            this._setVelocity(this._rigidBodyOne, speed);
        }
    }

    /**
     * 设置刚体速度
     * @param rigidBody 刚体
     * @param speed 速度
     */
    private _setVelocity(rigidBody: RigidBodyComponent, speed: number) {
        rigidBody.getAngularVelocity(this._velocity);
        Vec3.multiplyScalar(this._velocity, this._velocity, speed);
        rigidBody.setAngularVelocity(this._velocity);

        rigidBody.getLinearVelocity(this._velocity);
        Vec3.multiplyScalar(this._velocity, this._velocity, speed);
        rigidBody.setLinearVelocity(this._velocity);
    }

    /**
     * 播放榴莲四周闪光特效
     */
    private _playSuperCut() {
        resourceUtil.getEffect('superCut/superCut', (err: any, res: any) => {
            PoolManager.instance.putNode(this._ndSuperCut);
            let ndSuperCut: Node = PoolManager.instance.getNode(res, this.node.parent as Node) as Node;
            ndSuperCut.setWorldPosition(this.onePieceNode.worldPosition);
            let particle = ndSuperCut.getComponentInChildren(ParticleSystemComponent);
            particle?.clear();
            particle?.stop();
            particle?.play();

            let ani = ndSuperCut.getComponent(AnimationComponent) as AnimationComponent;

            //根据切割次数播放对应特效
            if (this._triggerNum < 8) {
                ani?.play('superCut0' + this._triggerNum);
                ani?.once(AnimationComponent.EventType.FINISHED, () => {
                    PoolManager.instance.putNode(ndSuperCut);
                });
            } else {
                ani?.play('superCut08');
                this._ndSuperCut = ndSuperCut;
            }
        });
    }

    /**
     * 播放榴莲炸裂特效
     */
    private _playSuperBoom() {
        resourceUtil.getEffect('superBomb/superBombAll', (err: any, res: any) => {
            let ndEffect: Node = PoolManager.instance.getNode(res, this.node.parent as Node);
            ndEffect.setWorldPosition(this.onePieceNode.worldPosition);
            
            EffectManager.instance.playEffect(ndEffect, true, true, this._scriptFightManager.gameSpeed, true, null, null);
        });
    }

    /**
     * 播放击中文字
     * @param pos 特效位置
     */
    private _playSpecialHit(pos: Vec3) {
        resourceUtil.getUIPrefabRes('common/specialHit', (err: any, res: any) => {
            if (!this._scriptSpecialHit) {
                let ndEffect: Node = PoolManager.instance.getNode(res, <Node>find('Canvas')) as Node;
                ndEffect.setPosition(pos);
                this._scriptSpecialHit = ndEffect.getComponent('SpecialHit') as SpecialHit;
            }
            this._scriptSpecialHit.show(this._triggerNum);
        });
    }

    update(deltaTime: number) {
        //如果物品整体离开屏幕、或者左右半边离开屏幕
        if (this._offScreen(this.onePieceNode) || (this._offScreen(this.rightPieceNode) && this._offScreen(this.leftPieceNode))) {

            //没有击中普通水果，整理水果离开屏幕
            if (this._offScreen(this.onePieceNode) && this.fruitInfo.type === constant.FRUIT_TYPE.NORMAL && this._scriptFightManager.gameSpeed === 1) {
                this._gameCamera?.convertToUINode(this.onePieceNode.worldPosition, <Node>find("Canvas"), this._uiPoint2);
                ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GET_SCORE, 0, constant.SCORE_TYPE.NO_HIT_FRUIT, this._uiPoint2);
                AudioManager.instance.playSound(constant.AUDIO_SOUND.FRUIT_DROP, false);
            }

            PoolManager.instance.putNode(this.node);

            if (this._ndTrail && this._ndTrail.parent) {
                PoolManager.instance.putNode(this._ndTrail);                
            }

            //没有击中炸弹，炸弹离开屏幕
            if (this.fruitInfo.type === constant.FRUIT_TYPE.BOMB) {
                AudioManager.instance.stopSingleSound(constant.AUDIO_SOUND.BOMB_FLY);
            }

            //没有击中特殊水果，特殊水果离开屏幕
            if (this.fruitInfo.type === constant.FRUIT_TYPE.SPECIAL) {
                AudioManager.instance.stopSingleSound(constant.AUDIO_SOUND.DURIAN_FLY);
            }
        }

        //设置物品向下的力，如果游戏结束则向下的力越大
        if (this.rightPieceNode && this.rightPieceNode.active && this._scriptFightManager) {
            let y = -3 * this._scriptFightManager.gameSpeed;

            if (this._scriptFightManager.isGameEnd) {
                y = -10 * this._scriptFightManager.gameSpeed;
            }

            this._forceRight.set(0, y, 0);
            this._rigidBodyRight.applyForce(this._forceRight);
        }

        if (this.leftPieceNode && this.leftPieceNode.active && this._scriptFightManager) {
            let y = -3 * this._scriptFightManager.gameSpeed;

            if (this._scriptFightManager.isGameEnd) {
                y = -10 * this._scriptFightManager.gameSpeed;
            }

            this._forceLeft.set(0, y, 0);
            this._rigidBodyLeft.applyForce(this._forceLeft);
        }

        if (this.onePieceNode.active && this._scriptFightManager) {
            let y = -2 * this._scriptFightManager.gameSpeed;

            if (this._scriptFightManager.isGameEnd) {
                y = -10 * this._scriptFightManager.gameSpeed;
            }

            this._forceOne.set(0, y, 0);
            this._rigidBodyOne.applyForce(this._forceOne);
        }

        //特殊水果（榴莲）
        if (this._triggerNum > 0 && !this._scriptFightManager.isGamePause) {
            this._timeTrigger -= deltaTime;

            //可点击触发时间为0或者游戏结束
            if (this._timeTrigger < 0 || this._scriptFightManager.isGameEnd) {

                //回收提示脚本
                if (this._scriptSpecialHit) {
                    PoolManager.instance.putNode(this._scriptSpecialHit.node);
                    this._scriptSpecialHit = null!;
                }

                this.colliderOne.enabled = false;
                let score = this._triggerNum;
                this._triggerNum = 0;

                let aniCom = this._gameCamera?.node.getComponent(AnimationComponent) as AnimationComponent;
                aniCom?.stop();
                let state = aniCom?.getState('camera01') as AnimationState;
                state.wrapMode = AnimationClip.WrapMode.Reverse;

                //榴莲播放爆炸效果
                aniCom?.play();

                aniCom?.once(AnimationComponent.EventType.FINISHED, () => {
                    this._gameCamera?.node.parent?.setWorldPosition(0, 0, 0);
                    // console.log('camera01 finish');
                    PoolManager.instance.putNode(this._ndSuperCut);
                    this._scriptFightManager.gameSpeed = 1;
                    this._explode(this._hitPoint, 10);

                    //加快游戏速度
                    ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GAME_SPEED_CHANGE, 1000, true, this._hitPoint, this._endTouchPos, this._previousPos);

                    this._playSuperBoom();

                    //分数提示
                    this._gameCamera?.convertToUINode(this._hitPoint, <Node>find("Canvas"), this._uiPoint3);
                    ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GET_SCORE, score, constant.SCORE_TYPE.HIT_SPECIAL, this._uiPoint3);

                    AudioManager.instance.stopSingleSound(constant.AUDIO_SOUND.DURIAN_FLY);
                    AudioManager.instance.playSound(constant.AUDIO_SOUND.DURIAN_EXPLODE, false);
                    AudioManager.instance.resumeSingleSound(constant.AUDIO_SOUND.BOMB_FLY);
                });
            }
        }
    }
}
