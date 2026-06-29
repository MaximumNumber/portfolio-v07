const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const url = require('url');

const PORT = 5000;
const HOST = '0.0.0.0';

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.md': 'text/markdown; charset=utf-8',
  '.pdf': 'application/pdf',
};

const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.json', '.svg', '.md']);

function getCacheControl(ext) {
  if (['.html', '.js', '.css', '.md', '.json'].includes(ext)) return 'no-cache';
  if (['.png', '.jpg', '.jpeg', '.gif', '.ico', '.woff', '.woff2', '.ttf'].includes(ext))
    return 'public, max-age=604800, immutable';
  return 'no-cache';
}

function makeEtag(mtime, size) {
  return '"' + mtime.getTime().toString(16) + '-' + size.toString(16) + '"';
}

function getPageUrl(req, urlPath) {
  const host = req.headers.host || 'localhost';
  const proto = (host.includes('.replit.app') || host.includes('.replit.dev')) ? 'https' : 'http';
  const cleanPath = urlPath.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  return proto + '://' + host + cleanPath;
}

function injectOgUrl(html, pageUrl) {
  const escaped = pageUrl.replace(/"/g, '&quot;');
  html = html.replace(
    /(<meta\s+property="og:url"\s+content=")[^"]*(")/,
    function (m, a, b) { return a + escaped + b; }
  );
  html = html.replace(
    /(<meta\s+name="twitter:url"\s+content=")[^"]*(")/,
    function (m, a, b) { return a + escaped + b; }
  );
  return html;
}

function serveHtml(req, res, resolvedPath, stats, urlPath) {
  const etag = makeEtag(stats.mtime, stats.size);
  const lastModified = stats.mtime.toUTCString();

  const ifNoneMatch = req.headers['if-none-match'];
  const ifModifiedSince = req.headers['if-modified-since'];

  if (
    (ifNoneMatch && ifNoneMatch === etag) ||
    (!ifNoneMatch && ifModifiedSince && new Date(ifModifiedSince) >= stats.mtime)
  ) {
    res.writeHead(304, { 'ETag': etag, 'Last-Modified': lastModified, 'Cache-Control': 'no-cache' });
    res.end();
    return;
  }

  fs.readFile(resolvedPath, 'utf8', function (err, html) {
    if (err) {
      res.writeHead(500);
      res.end();
      return;
    }

    html = injectOgUrl(html, getPageUrl(req, urlPath));

    const acceptEncoding = req.headers['accept-encoding'] || '';
    const canGzip = acceptEncoding.includes('gzip');
    const headers = {
      'Content-Type': 'text/html; charset=utf-8',
      'ETag': etag,
      'Last-Modified': lastModified,
      'Cache-Control': 'no-cache',
      'Vary': 'Accept-Encoding',
      'Connection': 'keep-alive',
    };

    if (req.method === 'HEAD') {
      if (canGzip) headers['Content-Encoding'] = 'gzip';
      res.writeHead(200, headers);
      res.end();
      return;
    }

    const buf = Buffer.from(html, 'utf8');
    if (canGzip) {
      zlib.gzip(buf, function (err2, compressed) {
        if (err2) {
          headers['Content-Length'] = buf.length;
          res.writeHead(200, headers);
          res.end(buf);
        } else {
          headers['Content-Encoding'] = 'gzip';
          res.writeHead(200, headers);
          res.end(compressed);
        }
      });
    } else {
      headers['Content-Length'] = buf.length;
      res.writeHead(200, headers);
      res.end(buf);
    }
  });
}

function serveFile(req, res, resolvedPath, stats, urlPath) {
  const ext = path.extname(resolvedPath).toLowerCase();

  if (ext === '.html') {
    serveHtml(req, res, resolvedPath, stats, urlPath || req.url.split('?')[0]);
    return;
  }

  const contentType = mimeTypes[ext] || 'application/octet-stream';
  const etag = makeEtag(stats.mtime, stats.size);
  const lastModified = stats.mtime.toUTCString();
  const cacheControl = getCacheControl(ext);

  const ifNoneMatch = req.headers['if-none-match'];
  const ifModifiedSince = req.headers['if-modified-since'];

  if (
    (ifNoneMatch && ifNoneMatch === etag) ||
    (!ifNoneMatch && ifModifiedSince && new Date(ifModifiedSince) >= stats.mtime)
  ) {
    res.writeHead(304, {
      'ETag': etag,
      'Last-Modified': lastModified,
      'Cache-Control': cacheControl,
    });
    res.end();
    return;
  }

  const headers = {
    'Content-Type': contentType,
    'ETag': etag,
    'Last-Modified': lastModified,
    'Cache-Control': cacheControl,
    'Vary': 'Accept-Encoding',
    'Connection': 'keep-alive',
  };

  const acceptEncoding = req.headers['accept-encoding'] || '';
  const canGzip = COMPRESSIBLE.has(ext) && acceptEncoding.includes('gzip');

  if (req.method === 'HEAD') {
    if (canGzip) headers['Content-Encoding'] = 'gzip';
    res.writeHead(200, headers);
    res.end();
    return;
  }

  if (canGzip) {
    headers['Content-Encoding'] = 'gzip';
    res.writeHead(200, headers);
    fs.createReadStream(resolvedPath).pipe(zlib.createGzip()).pipe(res);
  } else {
    headers['Content-Length'] = stats.size;
    res.writeHead(200, headers);
    fs.createReadStream(resolvedPath).pipe(res);
  }
}

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function extractFirstMarkdownImage(markdown) {
  var match = markdown.match(/!\[.*?\]\(([^\s)]+)/);
  if (!match) return null;
  var src = match[1].trim();
  if (/^https?:\/\//.test(src)) return src;
  return null;
}

function serveBlogPost(req, res, postFile) {
  const blogsPath = path.join(__dirname, 'data', 'blogs.json');
  const htmlPath  = path.join(__dirname, 'blog-post.html');
  const mdFile    = postFile.endsWith('.md') ? postFile : postFile + '.md';
  const mdPath    = path.join(__dirname, 'data', 'blogs', mdFile);

  fs.readFile(blogsPath, 'utf8', function (err1, jsonRaw) {
    fs.readFile(htmlPath, 'utf8', function (err2, html) {
      if (err2) { serve404(req, res); return; }

      fs.readFile(mdPath, 'utf8', function (err3, mdRaw) {
        let meta = null;
        if (!err1) {
          try {
            const posts = JSON.parse(jsonRaw);
            for (var i = 0; i < posts.length; i++) {
              if (posts[i].file === postFile || posts[i].file === mdFile) { meta = posts[i]; break; }
            }
          } catch (e) {}
        }

        if (meta) {
          const host    = req.headers.host || 'localhost';
          const proto   = (host.includes('.replit.app') || host.includes('.replit.dev')) ? 'https' : 'http';
          const pageUrl = proto + '://' + host + '/blog-post.html?post=' + encodeURIComponent(postFile);
          const ogTitle = escapeAttr('Mohammed Khalil \u2014 ' + (meta.title || 'Blog Post'));
          const desc    = escapeAttr(meta.description || 'A blog post by Mohammed Khalil on machine learning, NLP, and software development.');
          const pgTitle = escapeAttr((meta.title || 'Blog Post') + ' | Yare Sama');

          html = html
            .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/,        function (m, a, b) { return a + desc    + b; })
            .replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/,       function (m, a, b) { return a + ogTitle + b; })
            .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/,  function (m, a, b) { return a + desc    + b; })
            .replace(/(<meta\s+name="twitter:title"\s+content=")[^"]*(")/,       function (m, a, b) { return a + ogTitle + b; })
            .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/,  function (m, a, b) { return a + desc    + b; })
            .replace(/(<title>)[^<]*(<\/title>)/,                                function (m, a, b) { return a + pgTitle + b; });

          if (!err3 && mdRaw) {
            var firstImg = extractFirstMarkdownImage(mdRaw);
            if (firstImg) {
              var escapedImg = escapeAttr(firstImg);
              html = html
                .replace(/(<meta\s+property="og:image"\s+content=")[^"]*(")/,   function (m, a, b) { return a + escapedImg + b; })
                .replace(/(<meta\s+name="twitter:image"\s+content=")[^"]*(")/,   function (m, a, b) { return a + escapedImg + b; });
            }
          }

          html = injectOgUrl(html, pageUrl);
        } else {
          const host2  = req.headers.host || 'localhost';
          const proto2 = (host2.includes('.replit.app') || host2.includes('.replit.dev')) ? 'https' : 'http';
          const fallbackUrl = proto2 + '://' + host2 + '/blog-post?post=' + encodeURIComponent(postFile);
          html = injectOgUrl(html, fallbackUrl);
        }

        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache',
        });
        res.end(html);
      });
    });
  });
}

function serve404(req, res) {
  const page404 = path.join(__dirname, '404.html');
  fs.stat(page404, (err, stats) => {
    if (!err && stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      fs.createReadStream(page404).pipe(res);
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
    }
  });
}

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

const server = http.createServer((req, res) => {
  Object.entries(SECURITY_HEADERS).forEach(([k, v]) => res.setHeader(k, v));

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const urlPathRaw = parsedUrl.pathname;

  if (
    (urlPathRaw === '/blog-post.html' || urlPathRaw === '/blog-post') &&
    parsedUrl.query.post
  ) {
    const postFile = parsedUrl.query.post.replace(/[^a-zA-Z0-9._-]/g, '');
    if (postFile) {
      serveBlogPost(req, res, postFile);
      return;
    }
  }

  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';

  if (urlPath.includes('..')) {
    res.writeHead(403);
    res.end();
    return;
  }

  if (urlPath === '/sitemap.xml') {
    const host = req.headers.host || 'localhost';
    const proto = (host.includes('.replit.app') || host.includes('.replit.dev')) ? 'https' : 'http';
    const base = proto + '://' + host;
    const pages = ['/', '/projects', '/publications', '/blogs'];
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      pages.map(function (p) {
        return '  <url>\n    <loc>' + base + p + '</loc>\n    <changefreq>weekly</changefreq>\n    <priority>' + (p === '/' ? '1.0' : '0.8') + '</priority>\n  </url>';
      }).join('\n') +
      '\n</urlset>\n';
    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(xml);
    return;
  }

  if (urlPath === '/robots.txt') {
    const host = req.headers.host || 'localhost';
    const proto = (host.includes('.replit.app') || host.includes('.replit.dev')) ? 'https' : 'http';
    const robotsPath = path.join(__dirname, 'robots.txt');
    fs.readFile(robotsPath, 'utf8', function (err, data) {
      const content = (err ? '' : data.trimEnd()) + '\nSitemap: ' + proto + '://' + host + '/sitemap.xml\n';
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(content);
    });
    return;
  }

  const filePath = path.join(__dirname, urlPath);

  fs.stat(filePath, (err, stats) => {
    if (!err && stats.isFile()) {
      serveFile(req, res, filePath, stats, urlPath);
      return;
    }

    if (path.extname(urlPath) === '') {
      const htmlPath = filePath + '.html';
      fs.stat(htmlPath, (err2, stats2) => {
        if (!err2 && stats2.isFile()) {
          serveFile(req, res, htmlPath, stats2, urlPath);
        } else {
          serve404(req, res);
        }
      });
    } else {
      serve404(req, res);
    }
  });
});

server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

server.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
