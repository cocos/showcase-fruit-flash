import { _decorator, Component, Node, LabelComponent } from 'cc';
const { ccclass, property } = _decorator;
//数字脚本
@ccclass('NumItem')
export class NumItem extends Component {
    /**
     * 初始化数字
     * @param curNum 
     */
    public init (curNum: number) {
        let lbTxt = this.node.getComponent(LabelComponent) as LabelComponent;
        lbTxt.string = String(curNum % 10);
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
