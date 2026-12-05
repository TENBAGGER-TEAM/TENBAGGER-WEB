# Android 원격 웹 앱

웹 프로젝트(`TENBAGGER-WEB`)와 Android 앱 컨테이너(`TENBAGGER-APP`)를 분리했다. Android 앱은 빌드할 때 지정한 HTTPS 주소를 네이티브 WebView로 연다. 웹을 같은 주소에 배포하면 앱 화면도 다음 실행/새로고침 때 최신 버전으로 표시되어 APK 재배포가 필요 없다.

## 앱 빌드

```sh
cd TENBAGGER-APP/android
./gradlew assembleDebug -PwebUrl=https://your-deployed-web-url
```

`webUrl`에는 실제로 배포된 HTTPS 주소를 지정한다. HTTP는 `localhost`, `127.0.0.1`, Android 에뮬레이터의 `10.0.2.2`에서만 허용한다. 로컬 에뮬레이터 개발은 `-PwebUrl=http://10.0.2.2:3000`을 사용한다.

네이티브 기능, 앱 권한, 앱 이름/아이콘처럼 Android 바이너리에 포함되는 변경은 여전히 새 APK 배포가 필요하다. 웹과 API 배포는 각각 해당 서버의 배포를 수행한다. API는 웹에서 직접 호출하므로 서버 CORS에서 배포 웹 도메인을 허용해야 한다.
