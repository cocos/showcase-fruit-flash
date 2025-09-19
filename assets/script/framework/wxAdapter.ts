import { _decorator } from "cc";
const { ccclass, property } = _decorator;
//微信适配脚本
@ccclass("wxAdapter")
export class wxAdapter {
    public static start () {
        this._checkUpdate();
    }

    /**
     * 开启微信手机端右上角分享功能
     * @param title 标题
     * @param imageUrl 图片链接
     * @returns 
     */
    public static shareGame(title: string, imageUrl: string) {
        //@ts-ignore
        if (!window['wx']) {
            return;
        }   

        //@ts-ignore
        wx.showShareMenu({
            withShareTicket: true,
            complete: () => {

            }
        });

        //@ts-ignore
        if (wx.aldOnShareAppMessage) {
            //@ts-ignore
            wx.aldOnShareAppMessage(function() {
                // 用户点击了“转发”按钮
                return {
                    title: title,
                    imageUrl: imageUrl,

                };
            });
        } else {
        //@ts-ignore
            wx.onShareAppMessage(function() {
                // 用户点击了“转发”按钮
                return {
                    title: title,
                    imageUrl: imageUrl,

                };
            });
        }
    }

    /**
     * 检查是否有更新，微信小程序强制更新逻辑
     * @returns 
     */
    private static _checkUpdate() {
        //@ts-ignore
        if (!window['wx']) {
            return;
        }

        //@ts-ignore
        if (wx.getUpdateManager) {
            //@ts-ignore
            var updateManager = wx.getUpdateManager();
            //新的版本已经下载好
            updateManager.onUpdateReady(function() {
                //调用 applyUpdate 应用新版本并重启
                //@ts-ignore
                wx.showModal({
                    title: '温馨提示',
                    content: '新版本已经准备好，需重启应用',
                    confirmText: '重启更新',
                    success: function(res: any) {
                        if (res.confirm) {
                            updateManager.applyUpdate();
                        }
                    }
                });
            });
        }
    }
}
