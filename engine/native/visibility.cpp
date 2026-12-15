// ABI: center.xyz, size.xyz, linear albedo.rgb, roughness, material kind.
struct Box {
    float center[3], size[3], color[3], roughness, kind;
};
static_assert(sizeof(Box) == 44);
constexpr int limit = 65536;
static Box source[limit], visible[limit];
static float planes[6][4];

#define API(name) extern "C" __attribute__((export_name(#name)))
API(capacity) int capacity() { return limit; }
API(input) Box* input() { return source; }
API(output) Box* output() { return visible; }
API(frustum) float* frustum() { return planes[0]; }

static bool intersects(const Box& box) {
    for (const auto& plane : planes) {
        float distance = plane[3];
        for (int i = 0; i < 3; ++i) {
            // The support point furthest inside this half-space.
            distance += plane[i] * box.center[i]
                      + __builtin_fabsf(plane[i]) * box.size[i] * 0.5f;
        }
        if (distance < -0.0001f) return false;
    }
    return true;
}

API(cull) int cull(int count) {
    if (count < 0 || count > limit) return -1;
    int n = 0;
    for (int i = 0; i < count; ++i)
        if (intersects(source[i])) visible[n++] = source[i];
    return n;
}
