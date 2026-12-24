package tj.bh.bilyard;
import android.app.Activity;import android.content.*;import android.graphics.Bitmap;import android.net.Uri;import android.os.Bundle;import android.provider.MediaStore;import android.view.*;import android.webkit.*;import java.io.File;
/** Сайтни илова қилиб очади. Янгиланишлар сайтдан ўзи келади. */
public class MainActivity extends Activity {
  static final String SITE="https://dzhurabe.github.io/bahrom/";
  WebView w;ValueCallback<Uri[]> cb;File shot;boolean failed;
  static String link(Intent i){
    Uri u=i==null?null:i.getData();if(u==null)return null;
    String s=u.toString(),k=null;
    if(s.startsWith("bhbilyard://"))k=s.substring(12).replaceFirst("^w/","").replaceAll("/+$","");
    else if(s.startsWith(SITE)&&s.contains("#i="))k=s.substring(s.indexOf("#i=")+3);
    return k!=null&&k.matches("\\d{8,15}\\.[a-z0-9]{6,40}")?k:null;
  }
  void go(String k){w.loadUrl(k==null?SITE:SITE+"?a="+System.currentTimeMillis()+"#i="+k);}
  @Override protected void onCreate(Bundle b){
    super.onCreate(b);w=new WebView(this);w.setBackgroundColor(getColor(R.color.bg));setContentView(w);
    WebSettings s=w.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setDatabaseEnabled(true);s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);s.setAllowContentAccess(true);s.setTextZoom(100);s.setUserAgentString(s.getUserAgentString()+" BHApp/2");
    w.setWebViewClient(new WebViewClient(){
      @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
        String u=r.getUrl().toString();if(u.startsWith(SITE)&&!u.endsWith(".apk"))return false;
        if(!r.isForMainFrame())return false;
        if(u.startsWith("https://")||u.startsWith("tel:")||u.startsWith("whatsapp:"))try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(u)));}catch(Exception e){}
        return true;}
      @Override public void onPageStarted(WebView v,String u,Bitmap f){if(u.startsWith(SITE))failed=false;}
      @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){if(r.isForMainFrame()&&!failed){failed=true;v.loadDataWithBaseURL(null,OFF,"text/html","utf-8",null);}}
    });
    w.setWebChromeClient(new WebChromeClient(){
      @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> c,FileChooserParams p){
        if(cb!=null)cb.onReceiveValue(null);cb=c;shot=null;Intent cam=null;
        try{for(File f:Photo.dir(MainActivity.this).listFiles())f.delete();
          shot=new File(Photo.dir(MainActivity.this),"p"+System.currentTimeMillis()+".jpg");
          cam=new Intent(MediaStore.ACTION_IMAGE_CAPTURE);Uri u=Photo.uri(shot);cam.putExtra(MediaStore.EXTRA_OUTPUT,u);cam.setClipData(ClipData.newRawUri("",u));cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(Exception e){cam=null;}
        if(cam!=null&&p.isCaptureEnabled())try{startActivityForResult(cam,7);return true;}catch(Exception e){}
        shot=null;try{Intent g=new Intent(Intent.ACTION_GET_CONTENT);g.addCategory(Intent.CATEGORY_OPENABLE);g.setType("image/*");startActivityForResult(g,7);return true;}catch(Exception e){cb=null;return false;}
      }});
    w.addJavascriptInterface(new Js(),"BHA");
    go(link(getIntent()));
  }
  @Override protected void onNewIntent(Intent i){super.onNewIntent(i);String k=link(i);if(k!=null)go(k);}
  @Override protected void onActivityResult(int q,int r,Intent d){
    if(q!=7||cb==null)return;Uri[] o=null;
    if(r==RESULT_OK){if(d!=null&&d.getData()!=null)o=new Uri[]{d.getData()};else if(shot!=null&&shot.length()>0)o=new Uri[]{Photo.uri(shot)};}
    cb.onReceiveValue(o);cb=null;}
  @Override public boolean onKeyDown(int k,KeyEvent e){
    if(k!=KeyEvent.KEYCODE_BACK)return super.onKeyDown(k,e);
    w.evaluateJavascript("window.bhBack?bhBack():false",v->{if("true".equals(v))return;if("\"home\"".equals(v))moveTaskToBack(true);else if(w.canGoBack()&&!failed)w.goBack();else moveTaskToBack(true);});return true;}
  @Override protected void onResume(){super.onResume();w.onResume();if(failed)go(null);}
  @Override protected void onDestroy(){w.destroy();super.onDestroy();}
  /** Сайтдан фақат битта иш: JPEG расмни галереяга қўйиш */
  class Js {
    @JavascriptInterface public String savePic(String d,String n){
      String h="data:image/jpeg;base64,";if(d==null||n==null||!d.startsWith(h)||d.length()>4000000||!n.matches("BH_[0-9_-]{8,40}\\.jpg"))return "bad";
      try{byte[] b=android.util.Base64.decode(d.substring(h.length()),0);ContentValues v=new ContentValues();v.put("_display_name",n);v.put("mime_type","image/jpeg");
        if(android.os.Build.VERSION.SDK_INT>=29)v.put("relative_path","Pictures/BH Bilyard");
        else{if(checkSelfPermission("android.permission.WRITE_EXTERNAL_STORAGE")!=0){runOnUiThread(()->requestPermissions(new String[]{"android.permission.WRITE_EXTERNAL_STORAGE"},8));return "perm";}
          File f=new File(android.os.Environment.getExternalStoragePublicDirectory("Pictures"),"BH Bilyard");f.mkdirs();v.put("_data",new File(f,System.currentTimeMillis()+"_"+n).getPath());}
        Uri u=getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,v);
        try(java.io.OutputStream o=getContentResolver().openOutputStream(u)){o.write(b);}return "ok";}catch(Exception e){return "err";}}
  }
  static final String OFF="<meta name=viewport content='width=device-width'><body style='font:17px sans-serif;margin:0;min-height:100vh;display:grid;place-content:center;gap:14px;text-align:center;padding:24px;box-sizing:border-box;background:#0A6E5C;color:#fff'><b style='font-size:22px'>BH Бильярд</b><span>Интернет йўқ. Уланиб, қайта уриниб кўринг.</span><span>Нет интернета. Подключитесь и попробуйте снова.</span><span>Интернет нест. Пайваст шуда, боз кӯшиш кунед.</span><a href='"+SITE+"' style='background:#fff;color:#0A4A3C;border-radius:16px;padding:15px;font-weight:700;text-decoration:none'>↻</a>";
}
