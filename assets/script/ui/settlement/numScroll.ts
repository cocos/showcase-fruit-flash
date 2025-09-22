import { PoolManager } from './../../framework/poolManager';
import { _decorator, Component, Node, tween, Prefab, Vec3, UITransform } from 'cc';
import { NumItem } from './numItem';
const { ccclass, property } = _decorator;
//控制数字滚动
@ccclass('NumScroll')
export class NumScroll extends Component {
    @property(Node)
    public ndContent: Node = null!;//文字节点容器

    @property(Prefab)
    public pfNumItem: Prefab = null!;//文字预制体

    private _tweenNum: any = null!;//缓动对象
    private _unitHeight: number = 0;//单元高度
    private _targetNum: number = 0;//目标数字
    private _curNum: number = 0;//当前数字
    private _targetPos: Vec3 = new Vec3();//目标位置

    start () {
    }

    onDisable () {
        this._recycle();
    }

    /**
     * 开始滚动数字
     * @param targetNum 目标数字
     * @param index 第几位数字
     * @param callback 回调函数
     */
    public startScroll (targetNum: number, index: number, callback: Function) {
        this._curNum = 1;
        this._targetNum = targetNum;
        //预备下一个节点
        let ndPrepare = PoolManager.instance.getNode(this.pfNumItem, this.ndContent);
        let itemScript = ndPrepare.getComponent(NumItem);
        itemScript?.init(this._curNum);
        let height = ndPrepare.getComponent(UITransform)?.contentSize.height;

        height && (this._unitHeight = height);

        this.ndContent.setPosition(0, 0, 0);
        //切换数字总数，注意从0开始，所以后面加1
        let totalNum = (2 + index) * 10 + this._targetNum + 1;

        //目标高度
        let targetHeight = (totalNum - 0.5) * this._unitHeight;
        let costTime = totalNum * 0.1;

        this._closeTween();

        let oriPos = this.ndContent.position;
        this.ndContent.setPosition(oriPos.x, height * 0.5, oriPos.z);

        this._targetPos.set(oriPos.x, targetHeight, oriPos.z);

        this._tweenNum = tween(this.ndContent)
            .delay(index * 0.2)
            .to(costTime, { position: this._targetPos }, { easing: 'quadInOut' })
            .call(() => {
                callback && callback();
                this._closeTween();
                this._unitHeight = 0;
            }).start()
    }

    /**
     * 关闭缓动对象
     */
    private _closeTween () {
        if (this._tweenNum) {
            this._tweenNum.stop();
            this._tweenNum = null;
        }
    }

    /**
     * 回收数字容器下的子节点
     */
    private _recycle () {
        //除了第一节点，其他都回收，并将第一个点的位置重置
        for (let i = this.ndContent.children.length - 1; i >= 0; i--) {
            if (this.ndContent.children.length >= 2) {
                const element = this.ndContent.children[i - 1];

                if (element) {
                    PoolManager.instance.putNode(element);
                }
            }
        }

        let ndFirst = this.ndContent.children[0];
        ndFirst.setPosition(0, 0, 0);
        this.ndContent.setPosition(0, 0, 0);
    }

    update (deltaTime: number) {
        if (this.ndContent.children.length && this._unitHeight) {
            let ndLast = this.ndContent.children[this.ndContent.children.length - 1];

            //最后一个节点的Y值大于父节点Y值就新创建一个
            if (ndLast.worldPosition.y >= this.node.worldPosition.y) {
                this._curNum += 1;
                let ndItem = PoolManager.instance.getNode(this.pfNumItem, this.ndContent) as Node;

                //刷新数字
                let scriptNumItem = ndItem.getComponent(NumItem);
                scriptNumItem?.init(this._curNum);
            }
        }
    }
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
