
import { _decorator, Component, LabelComponent, view, UITransform, tween, Vec3, math, screen } from 'cc';
import * as i18n from '../../../../extensions/i18n/assets/LanguageData'

//多次连击提示脚本
const { ccclass, property } = _decorator;
@ccclass('SpecialHit')
export class SpecialHit extends Component {
    @property(LabelComponent)
    public lbHitNum: LabelComponent = null!;//文本组件

    private _tweenTip: any = null!;//缓动对象
    private _scale1: Vec3 = new Vec3();//缩放1
    private _scale2: Vec3 = new Vec3();//缩放2
    private _scale3: Vec3 = new Vec3();//缩放3

    start () {
    }

    /**
     * 展示提示
     * @param hitNum 击中数量
     */
    public show (hitNum: number) {
        i18n.updateSceneRenderers();

        this._closeTweenTip();

        if (hitNum === 2) {
            let scale1 = math.randomRange(0.6, 1.5);
            let scale2 = math.randomRange(0.6, 1.5);
            this._scale1.set(scale1, scale1, scale1);
            this._scale2.set(scale2, scale2, scale2);

            this.lbHitNum.string = String(hitNum);

            this._tweenTip = tween(this.node)
                .to(0.05, { scale: this._scale1 }, { easing: 'backOutIn' })
                .to(0.05, { scale: this._scale2 })
                .call(() => {
                    this._closeTweenTip();
                })
                .start();
        } else {
            let scale1 = math.randomRange(0.6, 1.5);
            let scale2 = math.randomRange(0.6, 1.5);
            let scale3 = math.randomRange(0.6, 1.5);
            this._scale1.set(scale1, scale1, scale1);
            this._scale2.set(scale2, scale2, scale2);
            this._scale3.set(scale3, scale3, scale3);

            this._tweenTip = tween(this.node)
                .to(0.05, { scale: this._scale1 })
                .call(() => {
                    this._closeTweenTip();
                    this.lbHitNum.string = String(hitNum);
                    this._tweenTip = tween(this.node)
                        .to(0.05, { scale: this._scale2 })
                        .to(0.05, { scale: this._scale3 })
                        .call(() => {
                            this._closeTweenTip();
                        })
                        .start();
                })
                .start();
        }

        //下面的处理是为了让文本内容始终保持在界面内

        let pos = this.node.getPosition();
        let width: number = this.node.getComponent(UITransform)?.width as number;
        let height: number = this.node.getComponent(UITransform)?.height as number;

        if ((Math.abs(pos.x) + width / 2) > screen.windowSize.width / 2) {
            let w = screen.windowSize.width / 2 - width / 2;
            pos.x = pos.x > 0 ? w : -w;
        }

        if ((Math.abs(pos.y) + height / 2) > screen.windowSize.height / 2) {
            let h = screen.windowSize.height / 2 - height / 2;
            pos.y = pos.y > 0 ? h : -h;
        }

        this.node.setPosition(pos);
    }

    /**
     * 关闭缓动
     */
    private _closeTweenTip () {
        if (this._tweenTip) {
            this._tweenTip.stop();
            this._tweenTip = null;
        }
    }

    // update (deltaTime: number) {
    //     // [4]
    // }
}

/**
 * [1] Class member could be defined like this.
 * [2] Use `property` decorator if your want the member to be serializable.
 * [3] Your initialization goes here.
 * [4] Your update function goes here.
 *
 * Learn more about scripting: https://docs.cocos.com/creator/3.0/manual/en/scripting/
 * Learn more about CCClass: https://docs.cocos.com/creator/3.0/manual/en/scripting/ccclass.html
 * Learn more about life-cycle callbacks: https://docs.cocos.com/creator/3.0/manual/en/scripting/life-cycle-callbacks.html
 */
