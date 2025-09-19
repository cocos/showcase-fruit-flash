import { _decorator, Component } from 'cc';
import { UIManager } from './../../framework/uiManager';
import { ClientEvent } from './../../framework/clientEvent';
import { AudioManager } from '../../framework/audioManager';
import { constant } from '../../framework/constant';
const { ccclass, property } = _decorator;
//暂停界面脚本
@ccclass('Pause')
export class Pause extends Component {
    start () {
        // [3]
    }

    /**
     * 展示界面
     */
    public show() {
        AudioManager.instance.stopAll();
    }

    /**
     * 点击返回
     */
    public onBtnBackClick () {
        ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GAME_STOP);
        UIManager.instance.hideDialog('pause/pause');
    }

    /**
     * 点击继续
     * @memberof Pause
     */
    public onBtnPlayClick () {
        ClientEvent.dispatchEvent(constant.EVENT_NAME.ON_GAME_RESUME);
        UIManager.instance.hideDialog('pause/pause');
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
