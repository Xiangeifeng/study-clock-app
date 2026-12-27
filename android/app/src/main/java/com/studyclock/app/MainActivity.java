package com.studyclock.app;

import android.app.PictureInPictureParams;
import android.content.res.Configuration;
import android.os.Build;
import android.os.Bundle;
import android.util.Rational;
import android.view.WindowManager;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // 时钟应用：保持屏幕常亮（配合网页端的 wakeLock 兜底）。
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    /**
     * 切到别的应用（比如去看微信消息）时，自动进入画中画——时钟缩成小窗继续显示。
     */
    @Override
    public void onUserLeaveHint() {
        super.onUserLeaveHint();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        if (isInPictureInPictureMode()) return;
        try {
            PictureInPictureParams.Builder builder = new PictureInPictureParams.Builder();
            builder.setAspectRatio(new Rational(16, 9));
            enterPictureInPictureMode(builder.build());
        } catch (Exception ignored) {
            // 部分 ROM 不支持，忽略即可
        }
    }

    /** 画中画进出时通知网页：只显示时钟。 */
    @Override
    public void onPictureInPictureModeChanged(boolean isInPip, Configuration config) {
        super.onPictureInPictureModeChanged(isInPip, config);
        String js = "window.__scPip=" + (isInPip ? "true" : "false")
                + ";document.documentElement.classList." + (isInPip ? "add" : "remove") + "('is-pip');";
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().evaluateJavascript(js, null);
            }
        } catch (Exception ignored) {
            // 忽略
        }
    }
}
