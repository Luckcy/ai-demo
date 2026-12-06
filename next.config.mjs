/** @type {import('next').NextConfig} */
const nextConfig = {
    output: "standalone", // 让 Docker 镜像只带运行必需文件
};

export default nextConfig;