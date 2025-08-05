package rebootedmvp.dto;

import rebootedmvp.Content;

public class ImageContentDTO extends ContentDTO {

    private String imageUrl;

    public ImageContentDTO(Long id, String title, String body, boolean isComplete, Long moduleId, String imageUrl) {
        super(id, Content.ContentType.Image, title, body, isComplete, moduleId);
        this.imageUrl = imageUrl;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }
}
