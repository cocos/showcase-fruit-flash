
import { _decorator, Component, Node, director, assetManager, game, instantiate } from 'cc';
import { constant } from './framework/constant';
import { PoolManager } from './framework/poolManager';
import { resourceUtil } from './framework/resourceUtil';
const { ccclass, property } = _decorator;

/**
 * Predefined variables
 * Name = login 挂载到login场景下的canvas节点, 展示开屏界面
 * DateTime = Wed Dec 22 2021 10:33:07 GMT+0800 (中国标准时间)
 * Author = yveda
 * FileBasename = login.ts
 * FileBasenameNoExtension = login
 * URL = db://assets/script/login.ts
 * ManualUrl = https://docs.cocos.com/creator/3.4/manual/zh/
 *
 */

@ccclass('login')
export class login extends Component {
    
    start() {
        console.log("login");

        game.addPersistRootNode(this.node);

        constant.LOGIN_TIME = Date.now();

        let bundleRoot = ["resources", "main"];
        let arr: any = [];

        //微信优化开屏加载性能
        //@ts-ignore
        if (window.wx) {
            bundleRoot.forEach((item: string) => {
                let p = new Promise((resolve, reject) => {
                    assetManager.loadBundle(item, function (err, bundle) {
                        if (err) {
                            return reject(err);
                        }

                        resolve(bundle);
                    });
                })

                arr.push(p);
            })

            Promise.all(arr).then(() => {
                director.loadScene("main", () => {
                }, () => {

                })
            })
        } else {
            director.loadScene("main", () => {
            }, () => {

            })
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
 * Learn more about scripting: https://docs.cocos.com/creator/3.4/manual/zh/scripting/
 * Learn more about CCClass: https://docs.cocos.com/creator/3.4/manual/zh/scripting/ccclass.html
 * Learn more about life-cycle callbacks: https://docs.cocos.com/creator/3.4/manual/zh/scripting/life-cycle-callbacks.html
 */
