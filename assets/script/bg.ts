
import { _decorator, Component, Node, instantiate } from 'cc';
import { resourceUtil } from './framework/resourceUtil';
const { ccclass, property } = _decorator;

/**
 * Predefined variables
 * Name = canvasBg
 * DateTime = Tue Dec 21 2021 20:07:28 GMT+0800 (中国标准时间)
 * Author = yveda
 * FileBasename = canvasBg.ts
 * FileBasenameNoExtension = canvasBg
 * URL = db://assets/script/canvasBg.ts
 * ManualUrl = https://docs.cocos.com/creator/3.4/manual/zh/
 *
 */
 
@ccclass('bg')
export class bg extends Component {
    // [1]
    // dummy = '';

    // [2]
    // @property
    // serializableDummy = 0;

    @property(Node)
    public ndChooseBg: Node = null!;

    start () {
        // [3]
        resourceUtil.loadEffectRes("chooseBgBox/chooseBgBox").then((pf: any)=>{
            let ndBg = instantiate(pf) as Node;
            ndBg.parent = this.node;
            // ndBg.layer = 1 << 17;

            this.ndChooseBg.active = false;
        })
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
 * Learn more about scripting: https://docs.cocos.com/creator/3.4/manual/zh/scripting/
 * Learn more about CCClass: https://docs.cocos.com/creator/3.4/manual/zh/scripting/ccclass.html
 * Learn more about life-cycle callbacks: https://docs.cocos.com/creator/3.4/manual/zh/scripting/life-cycle-callbacks.html
 */
