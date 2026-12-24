package tj.bh.bilyard;
import android.content.*;import android.database.*;import android.net.Uri;import android.os.ParcelFileDescriptor;import java.io.*;
/** Камера расмни шу ерга ёзади. Фақат битта cache папкаси, бошқа файлга йўл йўқ. */
public class Photo extends ContentProvider {
  static File dir(Context c){File d=new File(c.getCacheDir(),"cam");d.mkdirs();return d;}
  static Uri uri(File f){return Uri.parse("content://tj.bh.bilyard.photo/"+f.getName());}
  File file(Uri u) throws FileNotFoundException {String n=u.getLastPathSegment();if(n==null||!n.matches("p\\d+\\.jpg"))throw new FileNotFoundException();return new File(dir(getContext()),n);}
  public boolean onCreate(){return true;}
  public ParcelFileDescriptor openFile(Uri u,String m) throws FileNotFoundException {return ParcelFileDescriptor.open(file(u),ParcelFileDescriptor.parseMode(m));}
  public String getType(Uri u){return "image/jpeg";}
  public Cursor query(Uri u,String[] p,String s,String[] a,String o){try{File f=file(u);MatrixCursor c=new MatrixCursor(new String[]{"_display_name","_size"});c.addRow(new Object[]{f.getName(),f.length()});return c;}catch(Exception e){return null;}}
  public Uri insert(Uri u,ContentValues v){return null;}
  public int delete(Uri u,String s,String[] a){return 0;}
  public int update(Uri u,ContentValues v,String s,String[] a){return 0;}
}
