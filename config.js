/* 一期一会 — 設定。ここに書くURLは公開してよい物だけ（表そのもののID・パスワードは書かない）。 */
window.ICHIGO_CONFIG = {
  /* 受け口（Apps Script をウェブアプリとして公開したときに出るURL。…/exec で終わる） */
  API_URL: 'https://script.google.com/macros/s/AKfycbw95H39XQEC6CtFhnOUxZJihHvDslEWX_6kI7NgeS5CrYnq8VT72J7sJmJpUH9n9qYV/exec',

  /* 公開タブの読み込み先（「ウェブに公開」で、公開タブ・CSV を選んだときに出るURL） */
  WORKS_CSV_URL: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQZ-sxO1L6VWtiTWJNtJxaxxJlr3-Ypx75Pm2O5sk_A4w_xQZT9pwZGayiCPYnagWHEiIANVSGv_nXB/pub?gid=1937145893&single=true&output=csv',

  /* 送り方。'auto'＝試して決める（ふつうはこのまま）／'fetch'／'jsonp' */
  TRANSPORT: 'auto'
};
