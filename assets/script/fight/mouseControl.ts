import { ClientEvent } from './../framework/clientEvent';
import { AudioManager } from './../framework/audioManager';
import { _decorator, Component, Node, Vec3, Prefab, director, CameraComponent, geometry, PhysicsSystem, Vec2, find, EventTouch, view, Line, GradientRange, Color, physics, screen } from 'cc';
import { constant } from '../framework/constant';
import { Fruit } from './fruit';
import { PoolManager } from './../framework/poolManager';
import { resourceUtil } from '../framework/resourceUtil';
import { FightManager } from './fightManager';
const { ccclass, property } = _decorator;
//屏幕滑动控制脚本

const LINE_POS_CNT = 10;
let v3_1 = new Vec3();//临时变量
let ray: geometry.Ray = new geometry.Ray();
@ccclass('MouseControl')
export class MouseControl extends Component {
    private _score: number = 0;//分数
    private _previousPos: Vec2 = new Vec2();//上一次的划中水果的位置,也就是上一次的endTouchPos
    private _hitPoint: Vec3 = new Vec3();//当前击中水果的世界坐标
    private _needOneCut: boolean = false;//是否正在切割特殊水果
    private _startTouchPos: any = null;//滑动开始位置
    private _endTouchPos: any = null;//滑动终止位置
    private _isMove: boolean = false;//当前是否在滑动
    private _curMoveDistance: number = 0;//当前移动距离
    private _isAchieveSpeed = false;//是否达到指定速度
    private _lineCom: Line = null!;//线段组件
    private _linePosList: Array<Vec3> = new Array<Vec3>();//存放坐标点
    private _linePosIndex: number = 0;//第几个点位置
    private _trailAlpha: number = 0;//拖尾透明度0～1，默认初始为1，小于0则看不见
    private _camera: CameraComponent = null!;//相机组件
    private _lineCamera: CameraComponent = null!;//专门拍线段的摄像机
    private _startPos: Vec2 = new Vec2();//开始点击位置
    private _endPos: Vec2 = new Vec2();//最后点击位置
    private _zOrder: number = (0.3) / (1000 - 1);//z向量
    private _offsetDir: Vec2 = new Vec2();//触摸起始点跟终点的向量差
    private _uiPos: Vec3 = new Vec3();//3D坐标转UI本地坐标
    private _colorMax = new Color(255, 255, 255, 0);//颜色最大值
    private _colorMin = new Color(0, 0, 0, 0);//颜色最小值
    private _screenPos: Vec3 = new Vec3();//临时变量，屏幕坐标
    private _gradientRange: GradientRange = new GradientRange();//渐变色
    private _offsetPoints: Vec2[] = [//偏差点数组
        new Vec2(-0.2, 0.2), new Vec2(0, 0.2), new Vec2(0.2, 0.2),
        new Vec2(-0.2, 0), new Vec2(0, 0), new Vec2(0.2, 0),
        new Vec2(-0.2, -0.2), new Vec2(0, -0.2), new Vec2(0.2, -0.2),
    ];

    onLoad() {
        //生成线段节点
        resourceUtil.loadEffectRes("line/line").then((pf: any)=>{
            let ndLine = PoolManager.instance.getNode(pf, <Node>find('lineCamera'));
            this._lineCom = ndLine.getComponent(Line) as Line;
            // 设置宽度
            // this._lineCom.width.constant = 0.08;
        })
        
        this._camera = director.getScene()?.getComponentInChildren(CameraComponent) as CameraComponent;
        this._lineCamera = director.getScene()?.getChildByName('lineCamera')?.getComponent(CameraComponent) as CameraComponent;
    }

    start() {
        this.node.on(Node.EventType.TOUCH_START, this._onTouchStart, this);
        this.node.on(Node.EventType.TOUCH_MOVE, this._onTouchMove, this);
        this.node.on(Node.EventType.TOUCH_END, this._onTouchEnd, this);
        this.node.on(Node.EventType.TOUCH_CANCEL, this._onTouchCancel, this);
    }

    /**
     * 监听手指触电落在目标节点区域
     * @param event 
     */
    private _onTouchStart(event: EventTouch) {
        let touches = event.getTouches();
        let pos = touches[0].getLocation();

        this._startPos.set(pos);
        this._endPos.set(pos);
        this._linePosIndex = 0;
        this._trailAlpha = 1;
        this._updateTrailPoint();
        this._resetScore();
        this._needOneCut = false;
        this._previousPos.set(pos);
    }

    /**
     * 监听手指在屏幕移动
     * @param event 
     * @returns 
     */
    private _onTouchMove(event: EventTouch) {
        let touches = event.getTouches();

        if (this._startTouchPos == null) {
            this._startTouchPos = touches[0].getStartLocation();
        } else {
            this._startTouchPos = touches[0].getPreviousLocation();
        }

        this._endTouchPos = touches[0].getLocation();

        //松手时如果接触点在屏幕外则范围
        const size = screen.windowSize;
        if (this._endTouchPos.x > size.width || this._endTouchPos.x < 0 || this._endTouchPos.y < 0 || this._endTouchPos.y > size.height) {
            return;
        }

        this._isMove = true;

        Vec2.subtract(this._offsetDir, this._endTouchPos, this._startTouchPos);

        this._curMoveDistance = this._offsetDir.length();

        this._endPos.set(this._endTouchPos);

        var distance = Vec2.distance(this._startPos, this._endPos);

        // 滑动距离超过0.1才算作一次有效的滑动
        if (distance >= 0.1) {
            this._trailAlpha = 1;
            ++this._linePosIndex;

            // 添加坐标点到数组中
            this._updateTrailPoint();
        }

        this._startPos.set(this._endTouchPos);

        if (!this._needOneCut && this._offsetDir.length() > 5) {
            this._trigger(this._endTouchPos);
            this._previousPos.set(this._endTouchPos);
        }
    }

    /** 监听手指在离开屏幕
     * @param touch 
     */
    private _onTouchEnd(touch?: EventTouch) {
        this._endScore();

        this._isMove = false;
        this._curMoveDistance = 0;
        this._startTouchPos = null;
        this._endTouchPos = null;
    }

    /**
     * 监听手指在区域外离开屏幕
     * @param touch 
     */
    private _onTouchCancel(touch: EventTouch) {
        this._endScore();

        this._isMove = false;
        this._curMoveDistance = 0;
        this._startTouchPos = null;
        this._endTouchPos = null;
    }

    /**
     * 结束分数监听
     */
    private _endScore() {
        this._hitCombo();
        this._score = 0;
        this.unschedule(this._callbackFun);
        this.unschedule(this._resetScore);
    }

    /**
     * 刷新分数
     */
    private _resetScore() {
        this._hitCombo();
        this._score = 0;
    }

    /**
     * 每隔一段时间回调这个函数，更新分数
     */
    private _callbackFun() {
        this._hitCombo();
        this._score = 0;
    }

    /**
     * 检查是否触发连击
     */
    private _hitCombo() {
        if (this._score >= 3) {
            this._camera.convertToUINode(this._hitPoint, <Node>find("Canvas"), this._uiPos);
            ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GET_SCORE, this._score, constant.SCORE_TYPE.HIT_COMBO, this._uiPos);
        }
    }

    /**
     * 击中普通水果，增加分数
     */
    private _getScore() {
        this._score++;
        this.unschedule(this._callbackFun);
        this.unschedule(this._resetScore);
        this.scheduleOnce(this._callbackFun, 0.3);
        this.scheduleOnce(this._resetScore, 1);
    }

    /**
     * 击中水果/炸弹触发
     * @param pos 
     */
    private _trigger(pos: Vec2) {
        //每轮都检测9次，增大击中概率
        this._offsetPoints.forEach((offsetPos: Vec2) => {
            this._camera.screenPointToRay(pos.x + offsetPos.x, pos.y + offsetPos.y, ray);
            const mask: number = 0xffffffff;//检测所有类型
            const maxDistance: number = 100;
            if (PhysicsSystem.instance.raycast(ray, mask, maxDistance, true)) {
                let r = PhysicsSystem.instance.raycastResults;
                r.forEach((value: physics.PhysicsRayResult) => {
                    let ndTarget = value.collider.node;
                    let scriptFruit: Fruit = ndTarget.parent?.parent?.getComponent(Fruit) as Fruit;
                    if (scriptFruit && scriptFruit.fruitInfo.type === constant.FRUIT_TYPE.SPECIAL) {
                        //特殊水果
                        if (!this._needOneCut) {
                            this._needOneCut = true;
                            this.scheduleOnce(() => {
                                this._needOneCut = false;
                            }, 0.2);
                            scriptFruit.isTriggered = true;
                            ndTarget.emit('onTrigger', value.hitPoint, pos, this._previousPos);
                        }
                    } else if (scriptFruit && scriptFruit.colliderOne.enabled && scriptFruit.fruitInfo.type === constant.FRUIT_TYPE.BOMB) {
                        //炸弹
                        scriptFruit.colliderOne.enabled = false;
                        scriptFruit.isTriggered = true;
                        ndTarget.emit('onTrigger', value.hitPoint, pos, this._previousPos);
                    } else if (scriptFruit && scriptFruit.colliderOne.enabled) {
                        //普通水果
                        scriptFruit.colliderOne.enabled = false;
                        scriptFruit.isTriggered = true;

                        ndTarget.emit('onTrigger', value.hitPoint, pos, this._previousPos.clone());
                        this._getScore();
                    } else {
                        //UI界面上的水果、非游戏内的水果
                        ndTarget.emit('onTrigger', ndTarget);
                    }

                    this._hitPoint.set(ndTarget.worldPosition);
                });
            }
        });
    }

    /**
     * 设置线段颜色，主要是设置alpha值，慢慢变淡
     * @param dt 
     */
    private _setLineColor(dt: number) {
        if (this._trailAlpha > 0) {
            //渐变色类型
            this._gradientRange.mode = GradientRange.Mode.TwoColors;
            this._colorMax.set(255, 255, 255, this._trailAlpha * 255);
            this._colorMin.set(0, 0, 0, this._trailAlpha * 255);
            this._gradientRange.colorMax = this._colorMax;
            this._gradientRange.colorMin = this._colorMin;
            this._lineCom.color = this._gradientRange;

            // 慢慢变透明
            this._trailAlpha -= dt * 6;

            if (this._trailAlpha < 0) {
                this._colorMax.set(255, 255, 255, 0);
                this._colorMin.set(0, 0, 0, 0);
                this._gradientRange.colorMax = this._colorMax;
                this._gradientRange.colorMin = this._colorMin;
                this._lineCom.color = this._gradientRange;
            }
        }
    }

    /**
     * 当前线段划过的点更新到this.linePosList数组里面
     */
    private _updateTrailPoint() {
        if (this._linePosIndex < LINE_POS_CNT) {
            for (let i: number = this._linePosIndex; i < LINE_POS_CNT; ++i) {
                this._screenPos.set(this._endPos.x, this._endPos.y, this._zOrder);
                this._lineCamera.screenToWorld(this._screenPos, v3_1);

                if (!this._linePosList[i]) {
                    this._linePosList[i] = Vec3.clone(v3_1);
                } else {
                    this._linePosList[i].set(v3_1);
                }
            }
        } else {
            //超过10个，则后面的位置替换前面的位置
            for (let i: number = 0; i < LINE_POS_CNT - 1; ++i) {
                this._linePosList[i] = this._linePosList[i + 1];
            }

            this._screenPos.set(this._endPos.x, this._endPos.y, this._zOrder);
            this._lineCamera.screenToWorld(this._screenPos, v3_1);
            this._linePosList[LINE_POS_CNT - 1] = Vec3.clone(v3_1);
        }
    }

    /**
     * 画线：将已有的点连成一条线
     */
    private _setLinePos() {
        this._lineCom.positions = this._linePosList as never[];
    }

    update(deltaTime: number) {
        if (!this._lineCom) {
            return;
        }

        this._setLinePos();

        this._setLineColor(deltaTime);

        let speed = this._curMoveDistance / (deltaTime * 60);

        //速度达到指定值才播放一次音效
        if (speed >= 10) {
            if (this._isAchieveSpeed) {
                return;
            }
            this._isAchieveSpeed = true;
        } else {
            this._isAchieveSpeed = false;
        }

        if (this._isMove && this._isAchieveSpeed && FightManager.isGameInit) {
            AudioManager.instance.playSound(constant.AUDIO_SOUND.LINE);
        }
    }
}
