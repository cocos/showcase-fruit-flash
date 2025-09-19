import { _decorator, Component, LabelComponent, tween, Vec3, UITransform, view, screen } from 'cc';
import { PoolManager } from './../../framework/poolManager';
import { constant } from './../../framework/constant';
import * as i18n from '../../../../extensions/i18n/assets/LanguageData'

const { ccclass, property } = _decorator;
//战斗提示脚本
@ccclass('FightTip')
export class FightTip extends Component {
    private _tweenTip: any = null;//缓动对象
    private _costTime: number = 1.5;//耗时
    private _oriEuler: Vec3 = new Vec3();//初始角度
    private _scale1: Vec3 = new Vec3();//缩放1
    private _scale2: Vec3 = new Vec3();//缩放2

    start () {
        // Your initialization goes here.
    }

    /**
     * 展示战斗提示
     * @param tipType 提示类型
     * @param hitNum 数量
     * @param callback 回调函数
     */
    public show (tipType: number, hitNum: number | string, callback?: Function) {
        i18n.updateSceneRenderers();

        this._closeTweenTip();
        this._oriEuler.set(0, 0, 0);
        this.node.eulerAngles = this._oriEuler;
        this.node.setScale(0.7, 0.7, 0.7);
        let arrChildren = this.node.children;
        arrChildren.forEach((item) => {
            item.active = false;
        })

        let lbHitNum, lbScore;

        arrChildren[tipType].active = true;
        lbHitNum = arrChildren[tipType].getChildByName('hitNum')?.getComponent(LabelComponent);
        lbHitNum && (lbHitNum.string = String(hitNum));

        if (tipType === constant.TIP_TYPE.SPECIAL_HIT_EXPLODE) {
            lbScore = arrChildren[tipType].getChildByName('score')?.getChildByName('scoreNum')?.getComponent(LabelComponent);
            lbScore && (lbScore.string = String(hitNum));
        }

        let pos = this.node.getPosition();
        let width: number = arrChildren[tipType].getComponent(UITransform)?.width as number;
        let height: number = arrChildren[tipType].getComponent(UITransform)?.height as number;
        if ((Math.abs(pos.x) + width / 2) > screen.windowSize.width / 2) {
            let w = screen.windowSize.width / 2 - width / 2;
            pos.x = pos.x > 0 ? w : -w;
        }

        if ((Math.abs(pos.y) + height / 2) > screen.windowSize.height / 2) {
            let h = screen.windowSize.height / 2 - height / 2;
            pos.y = pos.y > 0 ? h : -h;
        }
        this.node.setPosition(pos);

        this._scale1.set(1, 1, 1);
        this._scale2.set(1, 1, 1);

        this._tweenTip = tween(this.node)
            .to(this._costTime * 0.4, { scale: this._scale1 }, { easing: 'backOutIn' })
            .to(this._costTime * 0.2, { scale: this._scale2 })
            .call(() => {
                this._closeTweenTip();
                PoolManager.instance.putNode(this.node);
                callback && callback();
            })
            .start();
    }

    /**
     * 重置缓动对象
     */
    private _closeTweenTip () {
        if (this._tweenTip) {
            this._tweenTip.stop();
            this._tweenTip = null;
        }
    }

    // update (deltaTime: number) {
    //     // Your update function goes here.
    // }
}
