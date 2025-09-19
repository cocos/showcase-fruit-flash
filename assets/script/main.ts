import { _decorator, Component, Node, PhysicsSystem, game, sys, find, director } from 'cc';
import { Util } from './framework/util';
import { wxAdapter } from './framework/wxAdapter';
import { AudioManager } from './framework/audioManager';
import { constant } from './framework/constant';
import { LocalConfig } from './framework/localConfig';
import { UIManager } from './framework/uiManager';
import * as i18n from '../../extensions/i18n/assets/LanguageData'
import { StorageManager } from './framework/storageManager';
import { FightManager } from './fight/fightManager';

const { ccclass, property } = _decorator;

@ccclass('Main')
export class Main extends Component {

    @property(Node)
    public audioNode: Node = null!;

    private _minLoadDuration: number = 4;//加载开屏最小持续时间

    protected onLoad (): void {
        i18n.init('zh');
    }

    start () {
        let frameRate = StorageManager.instance.getGlobalData("frameRate");
        if (typeof frameRate !== "number") {
            frameRate = constant.GAME_FRAME;
            //@ts-ignore
            if (window.wx && Util.checkIsLowPhone()) {
                frameRate = 30;
            }

            StorageManager.instance.setGlobalData("frameRate", frameRate);
        }

        console.log("###frameRate", frameRate);

        game.frameRate = frameRate;
        PhysicsSystem.instance.fixedTimeStep = 1 / frameRate;

        //@ts-ignore
        if (window.cocosAnalytics) {
            //@ts-ignore
            window.cocosAnalytics.init({
                appID: "699861599",              // 游戏ID
                version: '1.0.0',           // 游戏/应用版本号
                storeID: sys.platform.toString(),     // 分发渠道
                engine: "cocos",            // 游戏引擎
            });
        }

        LocalConfig.instance.loadConfig(() => {
            wxAdapter.shareGame(constant.GAME_NAME_CH, "");
            this._loadFinish();
        });

        director.addPersistRootNode(this.audioNode);

        AudioManager.instance.init(this.audioNode);
    }

    private _loadFinish () {
        this.scheduleOnce(() => {
            UIManager.instance.showDialog("choose/choose", [], () => {
                FightManager.isGameInit = true;
                find("CanvasLogin")?.destroy();
                console.log("###开屏界面展示时长", Date.now() - constant.LOGIN_TIME);
            });
        }, this._minLoadDuration)
    }
}
