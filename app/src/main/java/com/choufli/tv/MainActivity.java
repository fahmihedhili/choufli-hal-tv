package com.choufli.tv;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashSet;
import java.util.Set;

public class MainActivity extends Activity {

    /** Liste des séries, modifiable sur GitHub sans recompiler l'appli. */
    static final String CONFIG_URL =
            "https://raw.githubusercontent.com/fahmihedhili/choufli-hal-tv/main/series.json";

    private static final String UA =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

    private WebView web;
    private static final int REQ_PLAYER = 1;
    private String playingKey = "";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#14100c"));
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        web.requestFocus();
    }

    // ---------- Échanges avec la page ----------

    private void reply(final String callback, final String json) {
        final String arg = JSONObject.quote(json == null ? "" : json);
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                web.evaluateJavascript(callback + "(" + arg + ")", null);
            }
        });
    }

    private class Bridge {
        /** Charge series.json (GitHub, sinon cache, sinon version intégrée). */
        @JavascriptInterface
        public void loadConfig(final String callback) {
            new Thread(new Runnable() {
                @Override
                public void run() {
                    String json = null;
                    try {
                        String txt = httpGet(CONFIG_URL + "?t=" + (System.currentTimeMillis() / 60000), false);
                        new JSONObject(txt); // vérifie que le fichier est valide
                        json = txt;
                        writeCache("config", txt);
                    } catch (Exception e) {
                        json = readCache("config");
                    }
                    if (json == null) json = readAsset("series.json");
                    reply(callback, json);
                }
            }).start();
        }

        /** Récupère les épisodes d'une playlist YouTube : [{id, t}] */
        @JavascriptInterface
        public void loadPlaylist(final String listId, final String callback) {
            new Thread(new Runnable() {
                @Override
                public void run() {
                    String key = "pl_" + listId.replaceAll("[^A-Za-z0-9_-]", "");
                    String json;
                    try {
                        json = fetchPlaylist(listId);
                        writeCache(key, json);
                    } catch (Exception e) {
                        json = readCache(key);
                        if (json == null) json = "[]";
                    }
                    reply(callback, json);
                }
            }).start();
        }

        @JavascriptInterface
        public void play(final String key, final String title, final String episodesJson, final int index) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    playingKey = key;
                    Intent i = new Intent(MainActivity.this, PlayerActivity.class);
                    i.putExtra("episodes", episodesJson);
                    i.putExtra("season", title);
                    i.putExtra("index", index);
                    startActivityForResult(i, REQ_PLAYER);
                }
            });
        }
    }

    // ---------- Lecture d'une playlist YouTube ----------

    private String fetchPlaylist(String listId) throws Exception {
        String html = httpGet("https://www.youtube.com/playlist?list=" + listId + "&hl=ar", true);
        String marker = "var ytInitialData = ";
        int a = html.indexOf(marker);
        if (a < 0) throw new Exception("no data");
        a += marker.length();
        int b = html.indexOf(";</script>", a);
        JSONObject data = new JSONObject(html.substring(a, b));
        JSONArray out = new JSONArray();
        walk(data, out, new HashSet<String>());
        if (out.length() == 0) throw new Exception("empty");
        return out.toString();
    }

    private void walk(Object o, JSONArray out, Set<String> seen) {
        if (o instanceof JSONObject) {
            JSONObject j = (JSONObject) o;
            JSONObject lv = j.optJSONObject("lockupViewModel");
            JSONObject pv = j.optJSONObject("playlistVideoRenderer");
            if (lv != null) {
                String id = lv.optString("contentId", "");
                String t = "";
                JSONObject md = lv.optJSONObject("metadata");
                if (md != null) md = md.optJSONObject("lockupMetadataViewModel");
                if (md != null && md.optJSONObject("title") != null) t = md.optJSONObject("title").optString("content", "");
                add(out, seen, id, t);
                return;
            }
            if (pv != null) {
                String id = pv.optString("videoId", "");
                String t = "";
                JSONObject title = pv.optJSONObject("title");
                if (title != null) {
                    JSONArray runs = title.optJSONArray("runs");
                    if (runs != null && runs.length() > 0) t = runs.optJSONObject(0).optString("text", "");
                    else t = title.optString("simpleText", "");
                }
                add(out, seen, id, t);
                return;
            }
            JSONArray names = j.names();
            if (names == null) return;
            for (int i = 0; i < names.length(); i++) walk(j.opt(names.optString(i)), out, seen);
        } else if (o instanceof JSONArray) {
            JSONArray arr = (JSONArray) o;
            for (int i = 0; i < arr.length(); i++) walk(arr.opt(i), out, seen);
        }
    }

    private void add(JSONArray out, Set<String> seen, String id, String t) {
        if (id.length() != 11 || seen.contains(id)) return;
        seen.add(id);
        try {
            JSONObject e = new JSONObject();
            e.put("id", id);
            e.put("t", t);
            out.put(e);
        } catch (Exception ignored) {
        }
    }

    // ---------- Outils ----------

    private String httpGet(String url, boolean youtube) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(20000);
        c.setRequestProperty("User-Agent", UA);
        c.setRequestProperty("Accept-Language", "ar,fr;q=0.8");
        if (youtube) c.setRequestProperty("Cookie", "SOCS=CAI; CONSENT=YES+cb");
        c.setInstanceFollowRedirects(true);
        int code = c.getResponseCode();
        if (code != 200) throw new Exception("HTTP " + code);
        try (InputStream is = c.getInputStream()) {
            return readAll(is);
        } finally {
            c.disconnect();
        }
    }

    private static String readAll(InputStream is) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = is.read(buf)) > 0) out.write(buf, 0, n);
        return out.toString("UTF-8");
    }

    private String readAsset(String name) {
        try (InputStream is = getAssets().open(name)) {
            return readAll(is);
        } catch (Exception e) {
            return "{\"series\":[]}";
        }
    }

    private void writeCache(String key, String txt) {
        try (FileOutputStream f = new FileOutputStream(new File(getCacheDir(), key + ".json"))) {
            f.write(txt.getBytes("UTF-8"));
        } catch (Exception ignored) {
        }
    }

    private String readCache(String key) {
        File file = new File(getCacheDir(), key + ".json");
        if (!file.exists()) return null;
        try (FileInputStream f = new FileInputStream(file)) {
            return readAll(f);
        } catch (Exception e) {
            return null;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_PLAYER && resultCode == RESULT_OK && data != null) {
            int idx = data.getIntExtra("index", -1);
            if (idx >= 0) web.evaluateJavascript("watched(" + JSONObject.quote(playingKey) + "," + idx + ")", null);
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        int code = event.getKeyCode();
        if (code == KeyEvent.KEYCODE_BACK || code == KeyEvent.KEYCODE_ESCAPE) {
            if (event.getAction() == KeyEvent.ACTION_UP) {
                web.evaluateJavascript("goBack()", value -> {
                    if (!"true".equals(value)) finish();
                });
            }
            return true;
        }
        if (code == KeyEvent.KEYCODE_DPAD_CENTER || code == KeyEvent.KEYCODE_ENTER
                || code == KeyEvent.KEYCODE_NUMPAD_ENTER || code == KeyEvent.KEYCODE_BUTTON_A) {
            if (event.getAction() == KeyEvent.ACTION_UP) {
                web.evaluateJavascript("if(focused)focused.click()", null);
            }
            return true;
        }
        return super.dispatchKeyEvent(event);
    }
}
